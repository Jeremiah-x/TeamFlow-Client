export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (isApiError(error)) {
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Safely parses an HTTP error response from either JSON `{ "error": "..." }`
 * or plain-text middleware responses (`http.Error`).
 */
export async function parseErrorResponse(response: Response): Promise<ApiError> {
  const status = response.status;
  const contentType = response.headers.get("content-type") ?? "";
  let message = response.statusText || "Request failed";

  try {
    const rawText = await response.text();
    if (rawText) {
      if (contentType.includes("application/json")) {
        const parsed = JSON.parse(rawText) as { error?: unknown; message?: unknown };
        if (typeof parsed.error === "string" && parsed.error.trim()) {
          message = parsed.error.trim();
        } else if (typeof parsed.message === "string" && parsed.message.trim()) {
          message = parsed.message.trim();
        }
      } else {
        const trimmed = rawText.trim();
        if (trimmed && trimmed.length < 250) {
          message = trimmed;
        }
      }
    }
  } catch {
    // Keep fallback statusText message if body cannot be read/parsed.
  }

  if (status === 401 && !message) {
    message = "Your session has expired. Please sign in again.";
  } else if (status === 403 && (!message || message === "Forbidden")) {
    message = "You do not have permission to perform this action.";
  } else if (status >= 500) {
    message = "An unexpected server error occurred. Please try again.";
  }

  return new ApiError(status, message);
}
