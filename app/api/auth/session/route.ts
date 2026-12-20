import { NextResponse } from "next/server";
import {
  applySessionCookies,
  clearSessionCookies,
  forwardUpstreamError,
  getApiBaseUrl,
  readSessionTokens,
  refreshWithSingleFlight,
} from "@/lib/auth/server-session";
import type { AuthTokenResponseDTO, ProfileResponseDTO } from "@/types/api";

async function fetchProfile(accessToken: string): Promise<Response> {
  return fetch(`${getApiBaseUrl()}/profile`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
}

export async function GET() {
  const { accessToken, refreshToken } = await readSessionTokens();

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  let rotatedTokens: AuthTokenResponseDTO | null = null;
  let activeAccessToken = accessToken;

  try {
    let profileRes: Response | null = null;

    if (activeAccessToken) {
      profileRes = await fetchProfile(activeAccessToken);
    }

    if ((!profileRes || profileRes.status === 401) && refreshToken) {
      const refreshOutcome = await refreshWithSingleFlight(refreshToken);
      if (!refreshOutcome.ok) {
        const res = NextResponse.json(
          { authenticated: false, error: refreshOutcome.message },
          { status: refreshOutcome.status === 502 ? 502 : 401 }
        );
        if (refreshOutcome.status !== 502) {
          clearSessionCookies(res);
        }
        return res;
      }
      rotatedTokens = refreshOutcome.tokens;
      activeAccessToken = rotatedTokens.access_token;
      profileRes = await fetchProfile(activeAccessToken);
    }

    if (!profileRes) {
      const res = NextResponse.json({ authenticated: false }, { status: 401 });
      clearSessionCookies(res);
      return res;
    }

    if (profileRes.status === 401) {
      const res = NextResponse.json({ authenticated: false }, { status: 401 });
      clearSessionCookies(res);
      return res;
    }

    if (!profileRes.ok) {
      return forwardUpstreamError(profileRes);
    }

    const user = (await profileRes.json()) as ProfileResponseDTO;
    const res = NextResponse.json(
      { authenticated: true, user },
      { status: 200 }
    );
    if (rotatedTokens) {
      applySessionCookies(res, rotatedTokens);
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to connect to the TeamFlow API server." },
      { status: 502 }
    );
  }
}
