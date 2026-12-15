import type { Role } from "../../../generated/prisma/enums.js";

/** The public shape of a user. The password hash never leaves the service layer. */
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  avatar: { id: string; url: string } | null;
  createdAt: Date;
  updatedAt: Date;
}
