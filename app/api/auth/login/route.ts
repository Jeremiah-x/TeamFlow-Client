import { NextResponse } from "next/server";
import {
  applySessionCookies,
  forwardUpstreamError,
  getApiBaseUrl,
} from "@/lib/auth/server-session";
import type { AuthTokenResponseDTO } from "@/types/api";

export async function POST(request: Request) {
  let body: string;
  try {
    body = await request.text();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });

    if (!upstream.ok) {
      return forwardUpstreamError(upstream);
    }

    const tokens = (await upstream.json()) as AuthTokenResponseDTO;
    const response = NextResponse.json({ authenticated: true }, { status: 200 });
    applySessionCookies(response, tokens);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to connect to the TeamFlow API server." },
      { status: 502 }
    );
  }
}
