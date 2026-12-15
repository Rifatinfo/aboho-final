export type Role = "USER" | "ADMIN" | "EDITOR" | "CONTENT_MANAGER";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  avatar: { id: string; url: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** The signed-in staff member, with the permissions of their role. */
export interface StaffUser extends User {
  roleLabel: string;
  permissions: string[];
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
}
