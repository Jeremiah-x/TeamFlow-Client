import { NextResponse, type NextRequest } from "next/server";
import {
  applySessionCookies,
  clearSessionCookies,
  forwardUpstreamError,
  getApiBaseUrl,
  readSessionTokens,
  refreshWithSingleFlight,
} from "@/lib/auth/server-session";
import type { AuthTokenResponseDTO } from "@/types/api";

const ALLOWED_TOP_SEGMENTS = new Set(["profile", "organizations", "invitations"]);

function resolveSafeUpstreamPath(segments: string[]): string | null {
  if (!segments.length) return null;
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || seg.includes("..") || seg.includes("\\")) {
      return null;
    }
  }
  const top = segments[0];
  if (!ALLOWED_TOP_SEGMENTS.has(top)) {
    return null;
  }
  if (top === "invitations" && (segments.length !== 2 || segments[1] !== "accept")) {
    return null;
  }
  return `/${segments.map((s) => encodeURIComponent(s)).join("/")}`;
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const safePath = resolveSafeUpstreamPath(path);
  if (!safePath) {
    return NextResponse.json({ error: "Endpoint not found" }, { status: 404 });
  }

  const { accessToken, refreshToken } = await readSessionTokens();
  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD" && method !== "DELETE";
  const bodyText = hasBody ? await request.text() : undefined;

  const targetUrl = new URL(safePath, getApiBaseUrl());
  targetUrl.search = request.nextUrl.search;

  const callUpstream = async (token: string): Promise<Response> => {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (hasBody && bodyText) {
      headers["Content-Type"] = "application/json";
    }
    return fetch(targetUrl.toString(), {
      method,
      headers,
      body: hasBody && bodyText ? bodyText : undefined,
      redirect: "error",
      cache: "no-store",
    });
  };

  let activeAccessToken = accessToken;
  let rotatedTokens: AuthTokenResponseDTO | null = null;

  try {
    if (!activeAccessToken && refreshToken) {
      const outcome = await refreshWithSingleFlight(refreshToken);
      if (!outcome.ok) {
        const res = NextResponse.json(
          { error: outcome.message },
          { status: outcome.status === 502 ? 502 : 401 }
        );
        if (outcome.status !== 502) {
          clearSessionCookies(res);
        }
        return res;
      }
      rotatedTokens = outcome.tokens;
      activeAccessToken = rotatedTokens.access_token;
    }

    if (!activeAccessToken) {
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      clearSessionCookies(res);
      return res;
    }

    let upstream = await callUpstream(activeAccessToken);

    if (upstream.status === 401 && refreshToken && !rotatedTokens) {
      const outcome = await refreshWithSingleFlight(refreshToken);
      if (!outcome.ok) {
        const res = NextResponse.json(
          { error: outcome.message },
          { status: outcome.status === 502 ? 502 : 401 }
        );
        if (outcome.status !== 502) {
          clearSessionCookies(res);
        }
        return res;
      }
      rotatedTokens = outcome.tokens;
      upstream = await callUpstream(rotatedTokens.access_token);
    }

    if (upstream.status === 401) {
      const res = await forwardUpstreamError(upstream);
      clearSessionCookies(res);
      return res;
    }

    if (!upstream.ok) {
      const res = await forwardUpstreamError(upstream);
      if (rotatedTokens) applySessionCookies(res, rotatedTokens);
      return res;
    }

    if (upstream.status === 204) {
      const res = new NextResponse(null, { status: 204 });
      if (safePath === "/profile/password") {
        // Password change revokes all refresh tokens on the backend.
        clearSessionCookies(res);
      } else if (rotatedTokens) {
        applySessionCookies(res, rotatedTokens);
      }
      return res;
    }

    const raw = await upstream.text();
    const contentType = upstream.headers.get("content-type") ?? "application/json";
    const res = new NextResponse(raw, {
      status: upstream.status,
      headers: { "Content-Type": contentType },
    });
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(request, context);
}
