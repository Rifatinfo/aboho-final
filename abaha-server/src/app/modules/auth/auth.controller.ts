import type { Request, Response } from "express";
import { envVars, isProduction } from "../../config/env.js";
import { AUTH_COOKIES, GOOGLE_OAUTH_COOKIE } from "../../constants/auth.constants.js";
import { HttpStatus } from "../../constants/http-status.js";
import { requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import {
  clearAuthCookies,
  clearGoogleOAuthCookie,
  setAuthCookies,
  setGoogleOAuthCookie,
} from "../../utils/cookies.js";
import { sendResponse } from "../../utils/send-response.js";
import { userService } from "../user/user.service.js";
import { authService } from "./auth.service.js";
import type { AuthResult, GoogleSignInErrorCode, SessionContext } from "./auth.types.js";
import {
  googleOAuthStateSchema,
  type ChangePasswordBody,
  type ForgotPasswordBody,
  type GoogleCallbackQuery,
  type GoogleOAuthState,
  type GoogleStartQuery,
  type LoginBody,
  type RegisterBody,
  type ResetPasswordBody,
} from "./auth.validation.js";
import { GoogleSignInError } from "./google-sign-in.error.js";

const sessionContext = (req: Request): SessionContext => ({ userAgent: req.get("user-agent"), ipAddress: req.ip });

function readRefreshToken(req: Request): string | undefined {
  const token: unknown = req.cookies?.[AUTH_COOKIES.REFRESH_TOKEN];
  return typeof token === "string" ? token : undefined;
}

/**
 * Browsers use the httpOnly cookies. The access token is also returned in the
 * body for non-browser clients (mobile apps, scripts) that send it as a Bearer
 * header. The refresh token is cookie-only.
 */
function respondWithSession(res: Response, result: AuthResult, message: string, statusCode: 200 | 201 = HttpStatus.OK) {
  setAuthCookies(res, result.accessToken, result.refreshToken);
  sendResponse(res, { statusCode, message, data: { user: result.user, accessToken: result.accessToken } });
}

const register = catchAsync(async (req: Request<NoParams, unknown, RegisterBody>, res: Response) => {
  const result = await authService.register(req.body, sessionContext(req));
  respondWithSession(res, result, "Account created", HttpStatus.CREATED);
});

const login = catchAsync(async (req: Request<NoParams, unknown, LoginBody>, res: Response) => {
  const result = await authService.login(req.body, sessionContext(req));
  respondWithSession(res, result, "Logged in");
});

const refresh = catchAsync(async (req: Request, res: Response) => {
  try {
    const result = await authService.refresh(readRefreshToken(req), sessionContext(req));
    respondWithSession(res, result, "Session refreshed");
  } catch (error) {
    clearAuthCookies(res);
    throw error;
  }
});

const logout = catchAsync(async (req: Request, res: Response) => {
  await authService.logout(readRefreshToken(req));
  clearAuthCookies(res);
  sendResponse(res, { message: "Logged out", data: null });
});

const me = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.getUserById(requireUser(req).id);
  sendResponse(res, { message: "Current user", data: user });
});

function readGoogleOAuthState(req: Request): GoogleOAuthState | null {
  const raw: unknown = req.cookies?.[GOOGLE_OAUTH_COOKIE];
  if (typeof raw !== "string") return null;
  try {
    const parsed = googleOAuthStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Failures land on the frontend's own /login page, e.g. /login?error=forbidden. */
function loginErrorUrl(redirectTo: string, code: GoogleSignInErrorCode): string {
  const url = new URL("/login", redirectTo);
  url.searchParams.set("error", code);
  return url.toString();
}

const errorCode = (error: unknown): GoogleSignInErrorCode =>
  error instanceof GoogleSignInError ? error.code : "google_failed";

/** GET /auth/google?redirect=<frontend url>&scope=admin|user — sends the browser to Google. */
const googleStart = catchAsync(async (req: Request, res: Response) => {
  const { redirect, scope } = validatedQuery<GoogleStartQuery>(req);
  // Throws a 400 (JSON) for a non-allowed origin: never redirect somewhere untrusted.
  const redirectTo = authService.resolveAppRedirect(redirect);

  try {
    const { url, oauthState } = await authService.createGoogleAuthRequest(redirectTo, scope);
    setGoogleOAuthCookie(res, JSON.stringify(oauthState));
    res.redirect(302, url);
  } catch (error) {
    res.redirect(302, loginErrorUrl(redirectTo, errorCode(error)));
  }
});

/** GET /auth/google/callback — Google redirects here; sets the session and returns to the app. */
const googleCallback = catchAsync(async (req: Request, res: Response) => {
  const saved = readGoogleOAuthState(req);
  clearGoogleOAuthCookie(res); // single use, whatever the outcome
  const redirectTo = saved?.redirectTo ?? envVars.CLIENT_URL[0]!;

  try {
    const result = await authService.completeGoogleSignIn(validatedQuery<GoogleCallbackQuery>(req), saved, sessionContext(req));
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.redirect(302, redirectTo);
  } catch (error) {
    req.log.warn({ err: error }, "Google sign-in failed");
    res.redirect(302, loginErrorUrl(redirectTo, errorCode(error)));
  }
});

/**
 * There is no email service configured, so the reset link cannot be mailed.
 * Outside production it is returned in the response (and logged) so the flow
 * works end to end; in production staff get links from an admin
 * (/admin/users → "Reset link"). The response never reveals whether the
 * email exists.
 */
const forgotPassword = catchAsync(async (req: Request<NoParams, unknown, ForgotPasswordBody>, res: Response) => {
  const link = await authService.forgotPassword(req.body.email);
  if (link && !isProduction) req.log.info({ resetUrl: link.url }, "Password reset link (development only)");
  sendResponse(res, {
    message: "If an account exists for this email, a reset link has been issued.",
    data: !isProduction && link ? { devResetUrl: link.url, expiresAt: link.expiresAt } : null,
  });
});

const resetPassword = catchAsync(async (req: Request<NoParams, unknown, ResetPasswordBody>, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  sendResponse(res, { message: "Password updated. Sign in with your new password.", data: null });
});

const changePassword = catchAsync(async (req: Request<NoParams, unknown, ChangePasswordBody>, res: Response) => {
  await authService.changePassword(requireUser(req).id, req.body.currentPassword, req.body.newPassword);
  sendResponse(res, { message: "Password changed", data: null });
});

export const authController = {
  register,
  login,
  refresh,
  logout,
  me,
  googleStart,
  googleCallback,
  forgotPassword,
  resetPassword,
  changePassword,
};
