import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AuthTokenResponseDTO } from "@/types/api";

export const ACCESS_TOKEN_COOKIE = "tf_access_token";
export const REFRESH_TOKEN_COOKIE = "tf_refresh_token";

export function getApiBaseUrl(): string {
  return (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:8080"
  ).replace(/\/+$/, "");
}

const isProduction = process.env.NODE_ENV === "production";

export function applySessionCookies(
  response: NextResponse,
  tokens: AuthTokenResponseDTO
): void {
  const accessMaxAge =
    typeof tokens.expires_in === "number" && tokens.expires_in > 0
      ? tokens.expires_in
      : 900;

  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: accessMaxAge,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 0,
  });
}

export async function readSessionTokens(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
}> {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_TOKEN_COOKIE)?.value ?? null,
    refreshToken: store.get(REFRESH_TOKEN_COOKIE)?.value ?? null,
  };
}

type RefreshOutcome =
  | { ok: true; tokens: AuthTokenResponseDTO }
  | { ok: false; status: number; message: string };

const refreshInFlight = new Map<string, Promise<RefreshOutcome>>();

/**
 * Single-flight refresh per refresh token so concurrent requests from the browser
 * share the rotated token pair instead of racing and revoking each other.
 */
export async function refreshWithSingleFlight(
  refreshToken: string
): Promise<RefreshOutcome> {
  const existing = refreshInFlight.get(refreshToken);
  if (existing) {
    return existing;
  }

  const promise = (async (): Promise<RefreshOutcome> => {
    try {
      const upstream = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: "no-store",
      });

      if (!upstream.ok) {
        const text = await upstream.text().catch(() => "");
        let message = "Session expired. Please sign in again.";
        try {
          const parsed = JSON.parse(text) as { error?: string };
          if (parsed.error) message = parsed.error;
        } catch {
          if (text.trim()) message = text.trim();
        }
        return { ok: false, status: upstream.status, message };
      }

      const tokens = (await upstream.json()) as AuthTokenResponseDTO;
      return { ok: true, tokens };
    } catch {
      return {
        ok: false,
        status: 502,
        message: "Unable to reach authentication service.",
      };
    } finally {
      setTimeout(() => {
        refreshInFlight.delete(refreshToken);
      }, 1500);
    }
  })();

  refreshInFlight.set(refreshToken, promise);
  return promise;
}

export async function forwardUpstreamError(
  upstream: Response
): Promise<NextResponse> {
  const contentType = upstream.headers.get("content-type") ?? "";
  const raw = await upstream.text().catch(() => "");

  if (contentType.includes("application/json") && raw) {
    try {
      const json = JSON.parse(raw) as unknown;
      return NextResponse.json(json, { status: upstream.status });
    } catch {
      // fall through to wrapped error
    }
  }

  const message =
    raw.trim() || upstream.statusText || "Request failed";
  return NextResponse.json({ error: message }, { status: upstream.status });
}
