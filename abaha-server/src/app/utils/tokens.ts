import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { Role } from "../../generated/prisma/enums.js";
import { envVars } from "../config/env.js";
import type { AccessTokenPayload } from "../types/auth.types.js";

const JWT_ALGORITHM = "HS256";
const JWT_ISSUER = "abaha-api";
const JWT_AUDIENCE = "abaha-client";

const isRole = (value: unknown): value is Role => Object.values(Role).includes(value as Role);

export function signAccessToken({ sub, role }: AccessTokenPayload): string {
  return jwt.sign({ role }, envVars.JWT_ACCESS_SECRET, {
    algorithm: JWT_ALGORITHM,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    subject: sub,
    expiresIn: envVars.ACCESS_TOKEN_TTL_MINUTES * 60,
  });
}

/** Throws a jsonwebtoken error for an invalid, expired or tampered token. */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, envVars.JWT_ACCESS_SECRET, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  if (typeof decoded === "string" || !decoded.sub || !isRole(decoded["role"])) {
    throw new jwt.JsonWebTokenError("Malformed token payload");
  }
  return { sub: decoded.sub, role: decoded["role"] };
}

/** Refresh tokens are opaque random strings; only their SHA-256 hash is stored. */
export const generateRefreshToken = () => randomBytes(48).toString("base64url");

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
