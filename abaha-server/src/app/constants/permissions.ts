import { Role } from "../../generated/prisma/enums.js";

/**
 * Every permission the admin portal checks. ADMIN implicitly has all of them;
 * the other staff roles get the list stored in role_permissions (editable at
 * /admin/roles), seeded from DEFAULT_ROLE_PERMISSIONS.
 */
export const PERMISSIONS = {
  "dashboard.view": "View the dashboard",
  "content.view": "View all content",
  "content.create": "Create content and drafts",
  "content.edit": "Edit any content",
  "content.publish": "Publish, schedule, unpublish and archive content",
  "content.delete": "Delete content",
  "content.place": "Change where content appears (placements)",
  "structure.manage": "Manage categories, pages, routes and sections",
  "media.view": "Browse the media library",
  "media.upload": "Upload media",
  "media.edit": "Edit, replace and organise media",
  "media.delete": "Delete media",
  "authors.manage": "Manage author profiles",
  "menus.manage": "Manage navigation menus",
  "seo.manage": "Manage SEO metadata",
  "users.manage": "Manage staff accounts",
  "roles.manage": "Edit role permissions",
  "settings.manage": "Change site settings",
  "logs.view": "View activity logs",
  "writers.manage": "Create and manage writer accounts (an editor manages their own writers)",
  "reviews.manage": "Review writers' submissions: give feedback, request changes and approve",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const isPermission = (value: string): value is Permission => value in PERMISSIONS;

/** Roles that may sign in to the admin portal. */
export const STAFF_ROLES: Role[] = [Role.ADMIN, Role.EDITOR, Role.CONTENT_MANAGER];

export const isStaffRole = (role: Role) => STAFF_ROLES.includes(role);

/** Roles whose permissions are editable (ADMIN always has everything). */
export const EDITABLE_ROLES = [Role.EDITOR, Role.CONTENT_MANAGER] as const;

export const DEFAULT_ROLE_PERMISSIONS: Record<(typeof EDITABLE_ROLES)[number], Permission[]> = {
  [Role.EDITOR]: [
    "dashboard.view",
    "content.view",
    "content.create",
    "content.edit",
    "content.publish",
    "content.delete",
    "content.place",
    "media.view",
    "media.upload",
    "media.edit",
    "media.delete",
    "authors.manage",
    "menus.manage",
    "seo.manage",
    "logs.view",
    "writers.manage",
    "reviews.manage",
  ],
  [Role.CONTENT_MANAGER]: [
    "dashboard.view",
    "content.view",
    "content.create",
    "content.edit",
    "content.place",
    "media.view",
    "media.upload",
    "media.edit",
  ],
};

export const ROLE_LABELS: Record<Role, string> = {
  [Role.ADMIN]: "Admin",
  [Role.EDITOR]: "Editor",
  [Role.CONTENT_MANAGER]: "Content Manager",
  [Role.WRITER]: "Writer",
  [Role.USER]: "Site user",
};

/** Content types a writer can create in the writer workspace (the written formats). */
export const WRITER_CONTENT_TYPES = [
  "ARTICLE",
  "OPINION",
  "ANALYSIS",
  "INVESTIGATION",
  "INVESTIGATIVE_REPORT",
  "MEDIA_WATCH",
  "FACT_CHECK",
  "CASE_STUDY",
] as const;
