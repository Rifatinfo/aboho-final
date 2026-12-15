import type { GoogleSignInErrorCode } from "./auth.types.js";

/**
 * Google sign-in runs through browser redirects, not fetch, so failures are
 * reported by redirecting to the frontend's /login?error=<code> instead of a
 * JSON error body.
 */
export class GoogleSignInError extends Error {
  constructor(
    public readonly code: GoogleSignInErrorCode,
    message: string = code,
  ) {
    super(message);
    this.name = "GoogleSignInError";
  }
}
