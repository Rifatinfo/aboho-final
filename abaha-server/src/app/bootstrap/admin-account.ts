import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import { Role } from "../../generated/prisma/enums.js";
import { hashPassword } from "../utils/password.js";

/**
 * The first admin account, from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env.
 *
 * - On every server start, ensureAdminAccount() creates it if no account with
 *   that email exists yet, so a fresh deployment can be signed into without a
 *   separate seed step. An existing account is never changed here: the
 *   password in .env must not silently overwrite one changed in the admin.
 * - To force the password back to the .env value (forgotten password, first
 *   login failing), run `npm run admin:reset-password` once.
 */
type SeedAdmin = { email: string; password: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads and checks the .env values. Returns why they can't be used, if so. */
export function readSeedAdmin(): SeedAdmin | { problem: string } {
  const email = process.env["SEED_ADMIN_EMAIL"]?.trim().toLowerCase() ?? "";
  const password = process.env["SEED_ADMIN_PASSWORD"] ?? "";
  if (!email && !password) return { problem: "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are not set" };
  if (!EMAIL_RE.test(email)) return { problem: "SEED_ADMIN_EMAIL is missing or not a valid email" };
  // Same limits as sign-in: bcrypt only uses the first 72 bytes.
  if (password.length < 8 || password.length > 72) return { problem: "SEED_ADMIN_PASSWORD must be 8–72 characters" };
  return { email, password };
}

/** Startup: creates the admin from .env when it doesn't exist. Never throws (the API still starts). */
export async function ensureAdminAccount(): Promise<void> {
  try {
    const seed = readSeedAdmin();
    if ("problem" in seed) {
      const admins = await prisma.user.count({ where: { role: Role.ADMIN, isActive: true } });
      if (admins === 0) logger.warn(`No admin account exists and none can be created: ${seed.problem}.`);
      return;
    }
    const existing = await prisma.user.findUnique({ where: { email: seed.email }, select: { id: true } });
    if (existing) return;
    await prisma.user.create({
      data: { name: "Administrator", email: seed.email, password: await hashPassword(seed.password), role: Role.ADMIN },
    });
    logger.info({ email: seed.email }, "Admin account created from SEED_ADMIN_EMAIL");
  } catch (error) {
    logger.error({ err: error }, "Could not check or create the admin account");
  }
}

/**
 * `npm run admin:reset-password`: sets the .env admin's password to
 * SEED_ADMIN_PASSWORD (creating the account if needed), makes sure it is an
 * active ADMIN, and signs out its existing sessions.
 */
export async function resetAdminPassword(): Promise<{ email: string; created: boolean }> {
  const seed = readSeedAdmin();
  if ("problem" in seed) throw new Error(`${seed.problem} (set them in .env).`);
  const hash = await hashPassword(seed.password);
  const existing = await prisma.user.findUnique({ where: { email: seed.email }, select: { id: true } });
  if (!existing) {
    await prisma.user.create({ data: { name: "Administrator", email: seed.email, password: hash, role: Role.ADMIN } });
    return { email: seed.email, created: true };
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: existing.id }, data: { password: hash, role: Role.ADMIN, isActive: true } }),
    prisma.session.updateMany({ where: { userId: existing.id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  return { email: seed.email, created: false };
}
