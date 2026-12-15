import { API_ENDPOINTS } from "@/constants/api-endpoints";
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
const NO_REFRESH_PATHS = new Set<string>([
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
]);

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

/** One refresh at a time: concurrent 401s share the same refresh request. */
function refreshSession(): Promise<boolean> {
  refreshPromise ??= fetch(buildUrl(API_ENDPOINTS.AUTH.REFRESH), { method: "POST", credentials: "include" })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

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

  if (response.status === 401 && !skipRefresh && !NO_REFRESH_PATHS.has(path)) {
    if (await refreshSession()) return apiRequest<T>(path, { ...options, skipRefresh: true });
    onSessionExpired?.();
  }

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
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};

/** Human-readable message for any thrown value. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}

/**
 * Multipart upload that reports progress (fetch can't), with the same cookie
 * auth, one-time session refresh and ApiError handling as apiRequest.
 */
export function uploadWithProgress<T>(
  path: string,
  form: FormData,
  { onProgress, signal, skipRefresh }: { onProgress?: (fraction: number) => void; signal?: AbortSignal; skipRefresh?: boolean } = {},
): Promise<ApiSuccessResponse<T>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", buildUrl(path).toString());
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    const abort = () => xhr.abort();
    signal?.addEventListener("abort", abort, { once: true });
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    xhr.onerror = () => reject(new ApiError("Unable to reach the server. Check your connection and try again.", 0));
    xhr.onload = async () => {
      signal?.removeEventListener("abort", abort);
      if (xhr.status === 401 && !skipRefresh) {
        if (await refreshSession()) {
          uploadWithProgress<T>(path, form, { onProgress, signal, skipRefresh: true }).then(resolve, reject);
          return;
        }
        onSessionExpired?.();
      }
      let payload: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
      try {
        payload = xhr.responseText ? (JSON.parse(xhr.responseText) as ApiSuccessResponse<T> | ApiErrorResponse) : null;
      } catch {
        payload = null;
      }
      if (xhr.status < 200 || xhr.status >= 300 || !payload?.success) {
        const errorPayload = payload && !payload.success ? payload : null;
        reject(new ApiError(errorPayload?.message ?? `Upload failed with status ${xhr.status}`, xhr.status, errorPayload?.errors));
        return;
      }
      resolve(payload);
    };
    xhr.send(form);
  });
}
