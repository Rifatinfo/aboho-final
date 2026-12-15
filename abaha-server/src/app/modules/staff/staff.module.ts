import { createHash, randomBytes } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import { Role } from "../../../generated/prisma/enums.js";
import { envVars } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import {
  ALL_PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS,
  EDITABLE_ROLES,
  PERMISSIONS,
  ROLE_LABELS,
  STAFF_ROLES,
  isPermission,
} from "../../constants/permissions.js";
import { AppError } from "../../errors/app-error.js";
import { requirePermission, requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { hashPassword } from "../../utils/password.js";
import { buildPaginationMeta, getPaginationArgs, paginationQuerySchema } from "../../utils/pagination.js";
import { invalidatePermissionCache } from "../../utils/permissions.js";
import { sendResponse } from "../../utils/send-response.js";
import { publicUserSelect, toUserResponse } from "../user/user.mapper.js";

const RESET_TTL_MS = 60 * 60 * 1000;

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/\d/, "Password must contain a number");

export const passwordSchema = password;

/** Creates a one-time reset link (only its hash is stored). */
export async function createPasswordResetLink(userId: string): Promise<{ url: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + RESET_TTL_MS);
  await prisma.$transaction([
    // Only the newest link stays valid.
    prisma.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.create({
      data: { userId, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt },
    }),
  ]);
  return { url: `${envVars.ADMIN_URL}/admin/reset-password?token=${token}`, expiresAt };
}

const staffSelect = { ...publicUserSelect, lastLoginAt: true } satisfies Prisma.UserSelect;

const toStaff = (user: Prisma.UserGetPayload<{ select: typeof staffSelect }>) => {
  const { lastLoginAt, ...rest } = user;
  return { ...toUserResponse(rest), lastLoginAt, roleLabel: ROLE_LABELS[user.role] };
};

async function assertNotLastAdmin(targetId: string) {
  const target = await prisma.user.findUnique({ where: { id: targetId }, select: { role: true, isActive: true } });
  if (target?.role === Role.ADMIN && target.isActive) {
    const admins = await prisma.user.count({ where: { role: Role.ADMIN, isActive: true } });
    if (admins <= 1) throw AppError.badRequest("This is the only active admin. Make someone else an admin first.");
  }
}

// ─── Users ───────────────────────────────────────────────────────────────────

const idParams = z.object({ id: z.uuid() });

const listQuery = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
  role: z.enum(Role).optional(),
  scope: z.enum(["staff", "all"]).default("staff"),
  isActive: z.stringbool().optional(),
});

const createBody = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.email("Enter a valid email address").trim().toLowerCase().max(255),
  role: z.enum([Role.ADMIN, Role.EDITOR, Role.CONTENT_MANAGER]),
  password: password.optional(),
});

const updateBody = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(Role).optional(),
  isActive: z.boolean().optional(),
});

export const StaffRoutes = Router();
StaffRoutes.use(requirePermission("users.manage"));

StaffRoutes.get(
  "/",
  validateRequest({ query: listQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const query = validatedQuery<z.infer<typeof listQuery>>(req);
    const where: Prisma.UserWhereInput = {
      ...(query.scope === "staff" && !query.role && { role: { in: STAFF_ROLES } }),
      ...(query.role && { role: query.role }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: "insensitive" } },
          { email: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    const [users, total, byRole] = await prisma.$transaction([
      prisma.user.findMany({ where, select: staffSelect, orderBy: { createdAt: query.sortOrder }, ...getPaginationArgs(query) }),
      prisma.user.count({ where }),
      prisma.user.groupBy({ by: ["role"], _count: { _all: true }, orderBy: { role: "asc" } }),
    ]);
    res.status(HttpStatus.OK).json({
      success: true,
      message: "Users retrieved",
      data: users.map(toStaff),
      meta: buildPaginationMeta(total, query),
      counts: Object.fromEntries(byRole.map((r) => [r.role, (r._count as { _all: number })._all])),
    });
  }),
);

StaffRoutes.post(
  "/",
  validateRequest({ body: createBody }),
  catchAsync(async (req: Request<NoParams, unknown, z.infer<typeof createBody>>, res: Response) => {
    const existing = await prisma.user.findUnique({ where: { email: req.body.email }, select: { id: true } });
    if (existing) throw AppError.conflict("An account with this email already exists. Change its role instead.");
    const user = await prisma.user.create({
      data: {
        name: req.body.name,
        email: req.body.email,
        role: req.body.role,
        password: req.body.password ? await hashPassword(req.body.password) : null,
      },
      select: staffSelect,
    });
    // Without a password the new member sets their own through a reset link.
    const invite = req.body.password ? null : await createPasswordResetLink(user.id);
    await logActivity(req, { action: "create", entityType: "user", entityId: user.id, entityLabel: `${user.name} (${ROLE_LABELS[user.role]})` });
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Staff account created", data: { user: toStaff(user), invite } });
  }),
);

StaffRoutes.patch(
  "/:id",
  validateRequest({ params: idParams, body: updateBody }),
  catchAsync(async (req: Request<{ id: string }, unknown, z.infer<typeof updateBody>>, res: Response) => {
    const me = requireUser(req);
    const isSelf = req.params.id === me.id;
    if (isSelf && (req.body.role !== undefined || req.body.isActive !== undefined)) {
      throw AppError.badRequest("You cannot change your own role or status");
    }
    if ((req.body.role !== undefined && req.body.role !== Role.ADMIN) || req.body.isActive === false) {
      await assertNotLastAdmin(req.params.id);
    }
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id: req.params.id }, data: req.body, select: staffSelect });
      if (req.body.isActive === false || req.body.role !== undefined) {
        // Role/status changes take effect on the next request; end their sessions too.
        await tx.session.updateMany({ where: { userId: updated.id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      return updated;
    });
    await logActivity(req, {
      action: req.body.isActive === false ? "deactivate" : req.body.isActive === true ? "activate" : "update",
      entityType: "user",
      entityId: user.id,
      entityLabel: user.name,
      details: { fields: Object.keys(req.body), ...(req.body.role && { role: req.body.role }) },
    });
    sendResponse(res, { message: "User updated", data: toStaff(user) });
  }),
);

StaffRoutes.post(
  "/:id/reset-link",
  validateRequest({ params: idParams }),
  catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const user = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, name: true, isActive: true } });
    if (!user) throw AppError.notFound("User not found");
    if (!user.isActive) throw AppError.badRequest("Activate the account before sending a reset link");
    const link = await createPasswordResetLink(user.id);
    await logActivity(req, { action: "reset-password", entityType: "user", entityId: user.id, entityLabel: user.name });
    sendResponse(res, { message: "Reset link created", data: link });
  }),
);

StaffRoutes.delete(
  "/:id",
  validateRequest({ params: idParams }),
  catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    if (req.params.id === requireUser(req).id) throw AppError.badRequest("You cannot delete your own account");
    await assertNotLastAdmin(req.params.id);
    const user = await prisma.user.delete({ where: { id: req.params.id }, select: { id: true, name: true } });
    await logActivity(req, { action: "delete", entityType: "user", entityId: user.id, entityLabel: user.name });
    sendResponse(res, { message: "User deleted", data: null });
  }),
);

// ─── Roles ───────────────────────────────────────────────────────────────────

export const RoleRoutes = Router();

RoleRoutes.get(
  "/",
  catchAsync(async (_req: Request, res: Response) => {
    const [rows, counts] = await Promise.all([
      prisma.rolePermission.findMany(),
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    ]);
    const roles = STAFF_ROLES.map((role) => ({
      role,
      label: ROLE_LABELS[role],
      editable: role !== Role.ADMIN,
      userCount: counts.find((c) => c.role === role)?._count._all ?? 0,
      permissions:
        role === Role.ADMIN
          ? ALL_PERMISSIONS
          : (rows.find((r) => r.role === role)?.permissions.filter(isPermission) ??
            DEFAULT_ROLE_PERMISSIONS[role as (typeof EDITABLE_ROLES)[number]]),
    }));
    sendResponse(res, {
      message: "Roles",
      data: { roles, catalog: Object.entries(PERMISSIONS).map(([key, label]) => ({ key, label, group: key.split(".")[0] })) },
    });
  }),
);

RoleRoutes.put(
  "/:role",
  requirePermission("roles.manage"),
  validateRequest({
    params: z.object({ role: z.enum(EDITABLE_ROLES) }),
    body: z.object({ permissions: z.array(z.string()).max(100) }),
  }),
  catchAsync(async (req: Request<{ role: (typeof EDITABLE_ROLES)[number] }, unknown, { permissions: string[] }>, res: Response) => {
    const unknown = req.body.permissions.filter((p) => !isPermission(p));
    if (unknown.length) throw AppError.badRequest(`Unknown permission(s): ${unknown.join(", ")}`);
    const permissions = [...new Set(req.body.permissions)];
    await prisma.rolePermission.upsert({
      where: { role: req.params.role },
      update: { permissions },
      create: { role: req.params.role, permissions },
    });
    invalidatePermissionCache();
    await logActivity(req, {
      action: "update",
      entityType: "role",
      entityId: req.params.role,
      entityLabel: ROLE_LABELS[req.params.role],
      details: { permissions },
    });
    sendResponse(res, { message: "Permissions saved", data: { role: req.params.role, permissions } });
  }),
);
