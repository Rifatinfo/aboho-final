import type { UserResponse } from "../user/user.types.js";

export interface SessionContext {
  userAgent?: string;
  ipAddress?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult extends AuthTokens {
  user: UserResponse;
}

export type GoogleSignInScope = "admin" | "user";

/** The fields used from a verified Google ID token. */
export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

/** Sent to the frontend as `/login?error=<code>`; each has a message there. */
export type GoogleSignInErrorCode =
  | "google_unavailable"
  | "google_cancelled"
  | "google_failed"
  | "google_unverified"
  | "account_disabled"
  | "forbidden";
