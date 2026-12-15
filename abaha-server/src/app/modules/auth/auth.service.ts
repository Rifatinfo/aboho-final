import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { CodeChallengeMethod } from "google-auth-library";
import type { Role } from "../../../generated/prisma/enums.js";
import { isStaffRole } from "../../constants/permissions.js";
import { allowedOrigins } from "../../config/cors.js";
import { envVars } from "../../config/env.js";
import { getGoogleClient } from "../../config/google.js";
import { logger } from "../../config/logger.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { generateRefreshToken, hashToken, signAccessToken } from "../../utils/tokens.js";
import { createPasswordResetLink } from "../staff/staff.module.js";
import { publicUserSelect, toUserResponse } from "../user/user.mapper.js";
import type { AuthResult, AuthTokens, GoogleProfile, GoogleSignInScope, SessionContext } from "./auth.types.js";
import type { GoogleCallbackQuery, GoogleOAuthState, LoginBody, RegisterBody } from "./auth.validation.js";
import { GoogleSignInError } from "./google-sign-in.error.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Compared against when the email is unknown so both paths cost one bcrypt
// round, which keeps response timing from revealing registered emails.
const DUMMY_PASSWORD_HASH = await hashPassword("abaha-timing-safe-dummy-password");

/** Creates a session row (storing only the token hash) and returns the token pair. */
async function issueTokens(user: { id: string; role: Role }, context: SessionContext): Promise<AuthTokens> {
  const refreshToken = generateRefreshToken();
  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      userAgent: context.userAgent?.slice(0, 512),
      ipAddress: context.ipAddress?.slice(0, 64),
      expiresAt: new Date(Date.now() + envVars.REFRESH_TOKEN_TTL_DAYS * DAY_MS),
    },
  });
  return { accessToken: signAccessToken({ sub: user.id, role: user.role }), refreshToken };
}

async function register(data: RegisterBody, context: SessionContext): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) throw AppError.conflict("An account with this email already exists");

  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, password: await hashPassword(data.password) },
    select: publicUserSelect,
  });

  return { user: toUserResponse(user), ...(await issueTokens(user, context)) };
}

async function login(data: LoginBody, context: SessionContext): Promise<AuthResult> {
  const record = await prisma.user.findUnique({
    where: { email: data.email },
    select: { ...publicUserSelect, password: true },
  });

  const passwordMatches = await verifyPassword(data.password, record?.password ?? DUMMY_PASSWORD_HASH);
  // Google-only accounts have no password. The `!record.password` check is
  // essential: without it, typing the dummy string would match the dummy hash.
  if (!record || !record.password || !passwordMatches) throw AppError.unauthorized("Invalid email or password");
  if (!record.isActive) throw AppError.forbidden("This account has been deactivated");

  const { password: _password, ...user } = record;
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { user: toUserResponse(user), ...(await issueTokens(user, context)) };
}

/**
 * Starts a password reset. Always resolves the same way whether or not the
 * email exists, so the endpoint cannot be used to discover accounts. Returns
 * the link (for the caller to deliver) only when an account matched.
 */
async function forgotPassword(email: string): Promise<{ url: string; expiresAt: Date } | null> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, isActive: true } });
  if (!user || !user.isActive) return null;
  return createPasswordResetLink(user.id);
}

/** Completes a reset: sets the password, burns the token and signs out every session. */
async function resetPassword(token: string, password: string): Promise<void> {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: createHash("sha256").update(token).digest("hex") },
    include: { user: { select: { id: true, isActive: true } } },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date() || !record.user.isActive) {
    throw AppError.badRequest("This reset link is invalid or has expired. Ask for a new one.");
  }
  const hash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { password: hash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
}

/** Changes the signed-in user's password. Google-only accounts may set a first password without one. */
async function changePassword(userId: string, currentPassword: string | undefined, newPassword: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { password: true } });
  if (!user) throw AppError.notFound("User not found");
  if (user.password) {
    if (!currentPassword || !(await verifyPassword(currentPassword, user.password))) {
      throw AppError.badRequest("Your current password is incorrect", [{ path: "currentPassword", message: "Incorrect password" }]);
    }
  }
  await prisma.user.update({ where: { id: userId }, data: { password: await hashPassword(newPassword) } });
}

/**
 * Rotates the refresh token: the presented session is revoked and a new one is
 * issued. Presenting an already-revoked token means it was stolen and replayed,
 * so every session of that user is revoked.
 */
async function refresh(refreshToken: string | undefined, context: SessionContext): Promise<AuthResult> {
  if (!refreshToken) throw AppError.unauthorized("Refresh token missing");

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(refreshToken) },
    include: { user: { select: publicUserSelect } },
  });
  if (!session) throw AppError.unauthorized("Invalid refresh token");

  if (session.revokedAt) {
    await prisma.session.updateMany({
      where: { userId: session.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    logger.warn({ userId: session.userId }, "Refresh token reuse detected; all sessions revoked");
    throw AppError.unauthorized("Session is no longer valid");
  }
  if (session.expiresAt <= new Date()) throw AppError.unauthorized("Session expired");
  if (!session.user.isActive) throw AppError.forbidden("This account has been deactivated");

  // Conditional update guards against two concurrent refreshes with the same token.
  const { count } = await prisma.session.updateMany({
    where: { id: session.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (count === 0) throw AppError.unauthorized("Session is no longer valid");

  return { user: toUserResponse(session.user), ...(await issueTokens(session.user, context)) };
}

async function logout(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  await prisma.session.updateMany({
    where: { tokenHash: hashToken(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * Only redirect back to a frontend this API already trusts (CLIENT_URL), so
 * the sign-in flow can't be turned into an open redirect.
 */
function resolveAppRedirect(redirect: string): string {
  const url = new URL(redirect);
  if (!allowedOrigins.includes(url.origin)) throw AppError.badRequest("Redirect URL is not an allowed client origin");
  return url.toString();
}

/** Step 1: build Google's consent URL plus the state to remember until the callback. */
async function createGoogleAuthRequest(redirectTo: string, scope: GoogleSignInScope) {
  const client = getGoogleClient();
  if (!client) throw new GoogleSignInError("google_unavailable", "Google sign-in is not configured");

  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const oauthState: GoogleOAuthState = {
    state: randomBytes(32).toString("base64url"),
    codeVerifier,
    redirectTo,
    scope,
  };

  const url = client.generateAuthUrl({
    scope: ["openid", "email", "profile"],
    state: oauthState.state,
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
    prompt: "select_account",
  });

  return { url, oauthState };
}

const sameState = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Exchanges the code (with the PKCE verifier) and verifies the ID token Google returns. */
async function fetchGoogleProfile(code: string, codeVerifier: string): Promise<GoogleProfile> {
  const client = getGoogleClient();
  if (!client) throw new GoogleSignInError("google_unavailable", "Google sign-in is not configured");

  try {
    const { tokens } = await client.getToken({ code, codeVerifier });
    if (!tokens.id_token) throw new Error("Google did not return an ID token");

    // Checks the signature against Google's public keys, the issuer, the expiry
    // and that the token was issued to this app (audience).
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: envVars.GOOGLE_CLIENT_ID! });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) throw new Error("ID token is missing sub or email");

    return {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
      name: payload.name,
    };
  } catch (error) {
    logger.warn({ err: error }, "Google token exchange or verification failed");
    throw new GoogleSignInError("google_failed", "Could not verify the Google account");
  }
}

/**
 * Finds the account for a verified Google identity: by Google id first, then by
 * the (verified) email, linking the Google id on first use. With scope "admin"
 * nothing is ever created, and only active ADMIN accounts get a session.
 */
async function signInWithGoogle(profile: GoogleProfile, scope: GoogleSignInScope, context: SessionContext): Promise<AuthResult> {
  // Linking by email is only safe when Google vouches for the address.
  if (!profile.emailVerified) throw new GoogleSignInError("google_unverified", "Google email is not verified");

  const select = { ...publicUserSelect, googleId: true } as const;
  const existing =
    (await prisma.user.findUnique({ where: { googleId: profile.sub }, select })) ??
    (await prisma.user.findUnique({ where: { email: profile.email }, select }));

  if (existing) {
    if (existing.googleId && existing.googleId !== profile.sub) {
      logger.warn({ userId: existing.id }, "Email is already linked to a different Google account");
      throw new GoogleSignInError("google_failed", "Email is linked to a different Google account");
    }
    if (!existing.isActive) throw new GoogleSignInError("account_disabled", "Account is deactivated");
    // The admin portal is open to every staff role (admin, editor, content manager).
    if (scope === "admin" && !isStaffRole(existing.role)) throw new GoogleSignInError("forbidden", "Not a staff account");

    const linked = await prisma.user.update({
      where: { id: existing.id },
      data: { lastLoginAt: new Date(), ...(!existing.googleId && { googleId: profile.sub }) },
      select,
    });
    const { googleId: _googleId, ...user } = linked;
    return { user: toUserResponse(user), ...(await issueTokens(user, context)) };
  }

  if (scope === "admin") throw new GoogleSignInError("forbidden", "No admin account for this Google email");

  const created = await prisma.user.create({
    data: {
      name: (profile.name?.trim() || profile.email.split("@")[0] || "User").slice(0, 100),
      email: profile.email,
      googleId: profile.sub,
    },
    select: publicUserSelect,
  });
  return { user: toUserResponse(created), ...(await issueTokens(created, context)) };
}

/** Step 2: validate the callback against the saved state, then sign the user in. */
async function completeGoogleSignIn(
  query: GoogleCallbackQuery,
  saved: GoogleOAuthState | null,
  context: SessionContext,
): Promise<AuthResult> {
  if (query.error) {
    throw new GoogleSignInError(query.error === "access_denied" ? "google_cancelled" : "google_failed", query.error);
  }
  // Missing cookie (expired, different browser) or mismatched state = possible CSRF.
  if (!saved || !query.state || !query.code || !sameState(saved.state, query.state)) {
    throw new GoogleSignInError("google_failed", "Invalid or expired sign-in state");
  }

  const profile = await fetchGoogleProfile(query.code, saved.codeVerifier);
  return signInWithGoogle(profile, saved.scope, context);
}

export const authService = {
  register,
  login,
  forgotPassword,
  resetPassword,
  changePassword,
  refresh,
  logout,
  resolveAppRedirect,
  createGoogleAuthRequest,
  completeGoogleSignIn,
  signInWithGoogle,
};
