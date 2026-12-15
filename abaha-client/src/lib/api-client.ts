
import type { ApiErrorResponse, ApiSuccessResponse, ErrorDetail } from "@/types/api";
import { env } from "./env";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Field-level messages keyed by path, handy for forms. */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries(this.errors.map((error) => [error.path, error.message]));
  }
}

type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Plain objects are sent as JSON; FormData is sent as multipart. */
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  /** Internal: prevents refresh loops. */
  skipRefresh?: boolean;
}

// Auth endpoints never trigger a refresh-and-retry.
// const NO_REFRESH_PATHS = new Set<string>([
//   ,
// ]);

let refreshPromise: Promise<boolean> | null = null;
let onSessionExpired: (() => void) | null = null;

/** Registered by the AuthProvider so an expired session logs the user out of the UI. */
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${env.apiUrl}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url;
}

// /** One refresh at a time: concurrent 401s share the same refresh request. */
// function refreshSession(): Promise<boolean> {
//   refreshPromise ??= fetch(buildUrl(API_ENDPOINTS.AUTH.REFRESH), { method: "POST", credentials: "include" })
//     .then((response) => response.ok)
//     .catch(() => false)
//     .finally(() => {
//       refreshPromise = null;
//     });
//   return refreshPromise;
// }

async function parseBody<T>(response: Response): Promise<ApiSuccessResponse<T> | ApiErrorResponse | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as ApiSuccessResponse<T> | ApiErrorResponse;
  } catch {
    return null;
  }
}

/**
 * Typed fetch wrapper for the Express API. Sends the httpOnly auth cookies,
 * transparently refreshes an expired access token once, and turns every
 * failure into an ApiError.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccessResponse<T>> {
  const { method = "GET", body, query, signal, skipRefresh } = options;
  const isFormData = body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      credentials: "include",
      signal,
      headers: body !== undefined && !isFormData ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Unable to reach the server. Check your connection and try again.", 0);
  }

  // if (response.status === 401 && !skipRefresh && !NO_REFRESH_PATHS.has(path)) {
  //   if (await refreshSession()) return apiRequest<T>(path, { ...options, skipRefresh: true });
  //   onSessionExpired?.();
  // }

  const payload = await parseBody<T>(response);

  if (!response.ok || !payload?.success) {
    const errorPayload = payload && !payload.success ? payload : null;
    throw new ApiError(
      errorPayload?.message ?? `Request failed with status ${response.status}`,
      response.status,
      errorPayload?.errors,
    );
  }

  return payload;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};

/** Human-readable message for any thrown value. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}
