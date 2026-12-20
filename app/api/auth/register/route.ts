import { NextResponse } from "next/server";
import {
  forwardUpstreamError,
  getApiBaseUrl,
} from "@/lib/auth/server-session";

export async function POST(request: Request) {
  let body: string;
  try {
    body = await request.text();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${getApiBaseUrl()}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });

    if (!upstream.ok) {
      return forwardUpstreamError(upstream);
    }

    const user = (await upstream.json()) as unknown;
    return NextResponse.json(user, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to connect to the TeamFlow API server." },
      { status: 502 }
    );
  }
}
