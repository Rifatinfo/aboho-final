import { Role } from "../../generated/prisma/enums.js";
import { prisma } from "../config/prisma.js";
import {
  ALL_PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS,
  isPermission,
  isStaffRole,
  type Permission,
} from "../constants/permissions.js";

const TTL_MS = 30_000;
let cache: { at: number; map: Map<Role, Permission[]> } | null = null;

async function loadMap(): Promise<Map<Role, Permission[]>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map;
  const rows = await prisma.rolePermission.findMany();
  const map = new Map<Role, Permission[]>();
  for (const [role, defaults] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) map.set(role as Role, defaults);
  for (const row of rows) map.set(row.role, row.permissions.filter(isPermission));
  cache = { at: Date.now(), map };
  return map;
}

/** Called after role permissions are edited so the change applies immediately. */
export function invalidatePermissionCache() {
  cache = null;
}

export async function getPermissionsForRole(role: Role): Promise<Permission[]> {
  if (role === Role.ADMIN) return [...ALL_PERMISSIONS];
  if (!isStaffRole(role)) return [];
  return (await loadMap()).get(role) ?? [];
}

export async function roleHasPermission(role: Role, permission: Permission): Promise<boolean> {
  if (role === Role.ADMIN) return true;
  return (await getPermissionsForRole(role)).includes(permission);
}
