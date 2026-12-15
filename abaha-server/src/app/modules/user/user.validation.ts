import { z } from "zod";
import { Role } from "../../../generated/prisma/enums.js";
import { paginationQuerySchema } from "../../utils/pagination.js";

export const userIdParamsSchema = z.object({ id: z.uuid("Invalid user id") });

export const listUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
  role: z.enum(Role).optional(),
  isActive: z.stringbool().optional(),
  sortBy: z.enum(["createdAt", "name", "email"]).default("createdAt"),
});

export const updateProfileBodySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
});

export const updateUserStatusBodySchema = z.object({ isActive: z.boolean() });

export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateProfileBody = z.infer<typeof updateProfileBodySchema>;
export type UpdateUserStatusBody = z.infer<typeof updateUserStatusBodySchema>;
