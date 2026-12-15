import type { Prisma } from "../../../generated/prisma/client.js";
import { toPublicImageUrl } from "../../utils/image-storage.js";
import type { UserResponse } from "./user.types.js";

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  avatar: { select: { id: true, path: true } },
} satisfies Prisma.UserSelect;

type PublicUserRecord = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

export function toUserResponse({ avatar, ...user }: PublicUserRecord): UserResponse {
  return { ...user, avatar: avatar ? { id: avatar.id, url: toPublicImageUrl(avatar.path) } : null };
}
