import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "../../generated/prisma/enums.js";
import { prisma } from "../config/prisma.js";
import { AUTH_COOKIES } from "../constants/auth.constants.js";
import { isStaffRole, type Permission } from "../constants/permissions.js";
import { AppError } from "../errors/app-error.js";
import { roleHasPermission } from "../utils/permissions.js";
import { verifyAccessToken } from "../utils/tokens.js";

function extractAccessToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice("Bearer ".length).trim();
  const cookie: unknown = req.cookies?.[AUTH_COOKIES.ACCESS_TOKEN];
  return typeof cookie === "string" ? cookie : undefined;
}

/**
 * Accepts the access token from `Authorization: Bearer <token>` (API clients)
 * or the httpOnly access cookie (browser). The user is re-checked in the
 * database so deactivated accounts lose access immediately.
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = extractAccessToken(req);
  if (!token) throw AppError.unauthorized();

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) throw AppError.unauthorized("Access token expired");
    throw AppError.unauthorized("Invalid access token");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) throw AppError.unauthorized("Account is unavailable");

  req.user = { id: user.id, role: user.role, name: user.name };
  next();
}

/** Must run after `authenticate`. */
export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) throw AppError.forbidden();
    next();
  };

/** Must run after `authenticate`: only CMS staff (admin, editor, content manager). */
export function requireStaff(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) throw AppError.unauthorized();
  if (!isStaffRole(req.user.role)) throw AppError.forbidden("This account does not have admin portal access");
  next();
}

/**
 * Must run after `authenticate`. Passes when the user's role has every listed
 * permission (ADMIN always passes). Role permissions are read from the database
 * (cached briefly) so edits at /admin/roles take effect without a restart.
 */
export const requirePermission =
  (...permissions: Permission[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw AppError.unauthorized();
    for (const permission of permissions) {
      if (!(await roleHasPermission(req.user.role, permission))) {
        throw AppError.forbidden(`Missing permission: ${permission}`);
      }
    }
    next();
  };

/** Passes when the user's role has at least one of the given permissions. */
export const requireAnyPermission =
  (...permissions: Permission[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw AppError.unauthorized();
    for (const permission of permissions) {
      if (await roleHasPermission(req.user.role, permission)) return next();
    }
    throw AppError.forbidden(`Missing permission: ${permissions.join(" or ")}`);
  };

/** Returns the authenticated user or throws; use in controllers behind `authenticate`. */
export function requireUser(req: Request) {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}
