import type { Role } from "../../generated/prisma/enums.js";

/** The authenticated principal attached to `req.user` by the auth middleware. */
export interface AuthUser {
  id: string;
  role: Role;
  /** Display name, used for activity-log snapshots. */
  name?: string;
}

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}
