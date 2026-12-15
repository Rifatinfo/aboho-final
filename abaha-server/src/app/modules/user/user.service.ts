import type { Prisma } from "../../../generated/prisma/client.js";
import { ImageCategory, Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import type { AuthUser } from "../../types/auth.types.js";
import { deleteStoredImages, storeImages } from "../../utils/image-storage.js";
import { buildPaginationMeta, getPaginationArgs, type Paginated } from "../../utils/pagination.js";
import { publicUserSelect, toUserResponse } from "./user.mapper.js";
import type { ListUsersQuery, UpdateProfileBody } from "./user.validation.js";
import type { UserResponse } from "./user.types.js";

async function getUserById(id: string): Promise<UserResponse> {
  const user = await prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  if (!user) throw AppError.notFound("User not found");
  return toUserResponse(user);
}

async function getUserForRequester(id: string, requester: AuthUser): Promise<UserResponse> {
  if (requester.role !== Role.ADMIN && requester.id !== id) throw AppError.forbidden();
  return getUserById(id);
}

async function listUsers(query: ListUsersQuery): Promise<Paginated<UserResponse>> {
  const where: Prisma.UserWhereInput = {
    ...(query.role && { role: query.role }),
    ...(query.isActive !== undefined && { isActive: query.isActive }),
    ...(query.search && {
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { email: { contains: query.search, mode: "insensitive" } },
      ],
    }),
  };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: publicUserSelect,
      orderBy: { [query.sortBy]: query.sortOrder },
      ...getPaginationArgs(query),
    }),
    prisma.user.count({ where }),
  ]);

  return { items: users.map(toUserResponse), meta: buildPaginationMeta(total, query) };
}

async function updateProfile(userId: string, data: UpdateProfileBody): Promise<UserResponse> {
  const user = await prisma.user.update({ where: { id: userId }, data: { name: data.name }, select: publicUserSelect });
  return toUserResponse(user);
}

/**
 * Stores the new avatar in cdn-all-images/users/, swaps the reference and
 * removes the previous avatar (row + file) in one transaction.
 */
async function updateAvatar(userId: string, file: Express.Multer.File): Promise<UserResponse> {
  const [stored] = await storeImages([file], ImageCategory.USER);
  if (!stored) throw AppError.badRequest("An avatar image is required");

  let previousPath: string | undefined;
  try {
    const user = await prisma.$transaction(async (tx) => {
      const current = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { avatar: { select: { id: true, path: true } } },
      });
      const image = await tx.image.create({
        data: { ...stored, category: ImageCategory.USER, uploadedById: userId },
      });
      const updated = await tx.user.update({
        where: { id: userId },
        data: { avatarId: image.id },
        select: publicUserSelect,
      });
      if (current.avatar) {
        await tx.image.delete({ where: { id: current.avatar.id } });
        previousPath = current.avatar.path;
      }
      return updated;
    });

    if (previousPath) await deleteStoredImages([previousPath]);
    return toUserResponse(user);
  } catch (error) {
    await deleteStoredImages([stored.path]);
    throw error;
  }
}

async function removeAvatar(userId: string): Promise<UserResponse> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { avatar: { select: { id: true, path: true } } },
  });
  if (user.avatar) {
    // avatarId is cleared by the ON DELETE SET NULL relation.
    await prisma.image.delete({ where: { id: user.avatar.id } });
    await deleteStoredImages([user.avatar.path]);
  }
  return getUserById(userId);
}

/** Deactivating a user also revokes all of their sessions. */
async function setUserStatus(targetId: string, isActive: boolean, requester: AuthUser): Promise<UserResponse> {
  if (targetId === requester.id) throw AppError.badRequest("You cannot change your own status");

  const user = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({ where: { id: targetId }, data: { isActive }, select: publicUserSelect });
    if (!isActive) {
      await tx.session.updateMany({ where: { userId: targetId, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    return updated;
  });
  return toUserResponse(user);
}

export const userService = {
  getUserById,
  getUserForRequester,
  listUsers,
  updateProfile,
  updateAvatar,
  removeAvatar,
  setUserStatus,
};
