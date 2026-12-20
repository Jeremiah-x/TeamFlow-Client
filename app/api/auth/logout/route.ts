import { NextResponse } from "next/server";
import {
  clearSessionCookies,
  getApiBaseUrl,
  readSessionTokens,
} from "@/lib/auth/server-session";

export async function POST() {
  const { refreshToken } = await readSessionTokens();
  let serverRevoked = false;

  if (refreshToken) {
    try {
      const upstream = await fetch(`${getApiBaseUrl()}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: "no-store",
      });
      serverRevoked = upstream.ok;
    } catch {
      serverRevoked = false;
    }
  }

  const response = NextResponse.json(
    { ok: true, serverRevoked },
    { status: 200 }
  );
  clearSessionCookies(response);
  return response;
}
