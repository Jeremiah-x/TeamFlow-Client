import { ApiError, parseErrorResponse } from "@/lib/api/errors";

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

let inFlightRefresh: Promise<boolean> | null = null;
let unauthorizedListener: (() => void) | null = null;

export function setUnauthorizedListener(listener: (() => void) | null): void {
  unauthorizedListener = listener;
}

/**
 * Single-flight client refresh call to the BFF `/api/auth/refresh`.
 * Ensures concurrent 401 responses share one refresh attempt.
 */
export async function refreshBrowserSession(): Promise<boolean> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "same-origin",
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

async function performRequest<T>(
  url: string,
  options: ApiRequestOptions = {},
  hasRetried = false
): Promise<T> {
  const { body, headers, skipAuthRefresh, ...rest } = options;

  const requestHeaders = new Headers(headers);
  const hasPayload = body !== undefined;

  if (hasPayload && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...rest,
    credentials: "same-origin",
    headers: requestHeaders,
    body: hasPayload ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && !skipAuthRefresh && !hasRetried) {
    const refreshed = await refreshBrowserSession();
    if (refreshed) {
      return performRequest<T>(url, options, true);
    }
    unauthorizedListener?.();
  } else if (response.status === 401 && !skipAuthRefresh) {
    unauthorizedListener?.();
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(response.status, "Invalid JSON response from server.");
  }
}

/**
 * Typed client for calling TeamFlow Go API endpoints via the Next.js BFF proxy.
 */
export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return performRequest<T>(`/api/proxy${normalizedPath}`, options);
}

/**
 * Typed client for calling Next.js BFF auth routes (`/api/auth/*`).
 */
export async function bffRequest<T>(
  path: string,
  options?: ApiRequestOptions
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return performRequest<T>(`/api${normalizedPath}`, {
    skipAuthRefresh: true,
    ...options,
  });
}
