import type { CookieOptions, Response } from "express";
import { envVars, isProduction } from "../config/env.js";
import {
  AUTH_COOKIES,
  GOOGLE_OAUTH_COOKIE,
  GOOGLE_OAUTH_COOKIE_PATH,
  GOOGLE_OAUTH_TTL_MS,
  REFRESH_COOKIE_PATH,
} from "../constants/auth.constants.js";

// SameSite=Lax plus the CORS allow-list protect the cookie-authenticated
// mutation endpoints against CSRF, as long as client and API share a
// registrable domain (abaha.com + api.abaha.com, or localhost in development).
const baseCookie: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  ...(envVars.COOKIE_DOMAIN && { domain: envVars.COOKIE_DOMAIN }),
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const refreshMaxAge = envVars.REFRESH_TOKEN_TTL_DAYS * DAY_MS;

  res.cookie(AUTH_COOKIES.ACCESS_TOKEN, accessToken, {
    ...baseCookie,
    path: "/",
    maxAge: envVars.ACCESS_TOKEN_TTL_MINUTES * 60 * 1000,
  });
  res.cookie(AUTH_COOKIES.REFRESH_TOKEN, refreshToken, {
    ...baseCookie,
    path: REFRESH_COOKIE_PATH,
    maxAge: refreshMaxAge,
  });
  res.cookie(AUTH_COOKIES.SESSION_FLAG, "1", { ...baseCookie, path: "/", maxAge: refreshMaxAge });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(AUTH_COOKIES.ACCESS_TOKEN, { ...baseCookie, path: "/" });
  res.clearCookie(AUTH_COOKIES.REFRESH_TOKEN, { ...baseCookie, path: REFRESH_COOKIE_PATH });
  res.clearCookie(AUTH_COOKIES.SESSION_FLAG, { ...baseCookie, path: "/" });
}

// SameSite=Lax is what makes this work: the browser still sends the cookie on
// Google's top-level GET redirect back to the callback, but never on a
// cross-site subrequest.
export function setGoogleOAuthCookie(res: Response, value: string) {
  res.cookie(GOOGLE_OAUTH_COOKIE, value, { ...baseCookie, path: GOOGLE_OAUTH_COOKIE_PATH, maxAge: GOOGLE_OAUTH_TTL_MS });
}

export function clearGoogleOAuthCookie(res: Response) {
  res.clearCookie(GOOGLE_OAUTH_COOKIE, { ...baseCookie, path: GOOGLE_OAUTH_COOKIE_PATH });
}
