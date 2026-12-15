export const AUTH_COOKIES = {
  ACCESS_TOKEN: "abaha_access",
  REFRESH_TOKEN: "abaha_refresh",
  /** Non-secret flag readable by the Next.js proxy for optimistic redirects. */
  SESSION_FLAG: "abaha_session",
} as const;

/** The refresh cookie is only ever sent to the auth endpoints. */
export const REFRESH_COOKIE_PATH = "/api/v1/auth";

/** Short-lived cookie holding the OAuth state + PKCE verifier between redirect and callback. */
export const GOOGLE_OAUTH_COOKIE = "abaha_oauth";
export const GOOGLE_OAUTH_COOKIE_PATH = "/api/v1/auth/google";
export const GOOGLE_OAUTH_TTL_MS = 10 * 60 * 1000;
