import { NextResponse } from "next/server";
import {
  applySessionCookies,
  clearSessionCookies,
  readSessionTokens,
  refreshWithSingleFlight,
} from "@/lib/auth/server-session";

export async function POST() {
  const { refreshToken } = await readSessionTokens();

  if (!refreshToken) {
    const res = NextResponse.json(
      { error: "No active refresh session." },
      { status: 401 }
    );
    clearSessionCookies(res);
    return res;
  }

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

  const res = NextResponse.json({ authenticated: true }, { status: 200 });
  applySessionCookies(res, outcome.tokens);
  return res;
}
