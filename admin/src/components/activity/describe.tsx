import type { ActivityLog } from "@/types/cms";

const VERBS: Record<string, string> = {
  create: "created",
  update: "updated",
  delete: "deleted",
  publish: "published",
  unpublish: "unpublished",
  schedule: "scheduled",
  archive: "archived",
  restore: "restored",
  upload: "uploaded",
  replace: "replaced the file of",
  reorder: "reordered",
  place: "changed the placements of",
  unplace: "removed from a section",
  duplicate: "duplicated",
  show: "made visible",
  hide: "hid",
  activate: "activated",
  deactivate: "deactivated",
  "reset-password": "created a password reset link for",
  "update-seo": "updated the SEO of",
  feature: "featured",
  unfeature: "unfeatured",
  // Writer workspace & editorial review
  write: "started writing",
  submit: "submitted",
  resubmit: "resubmitted",
  withdraw: "withdrew",
  "review-start": "started reviewing",
  "request-changes": "asked for changes to",
  approve: "approved",
  comment: "commented on",
  "editor-edit": "edited",
  "save-version": "saved a version of",
  "restore-version": "restored an earlier version of",
};

const ENTITY: Record<string, string> = {
  content: "",
  category: "category",
  subcategory: "subcategory",
  page: "page",
  route: "route",
  section: "section",
  placement: "",
  media: "media",
  menu: "menu",
  "menu-item": "menu item",
  user: "user",
  role: "role",
  setting: "",
  author: "author",
};

/** "Rina published “শিরোনাম”" */
export function describeActivity(log: ActivityLog): string {
  const who = log.userName ?? "Someone";
  const verb = VERBS[log.action] ?? log.action;
  const what = ENTITY[log.entityType] ?? log.entityType;
  const scheduled = log.details && (log.details as { scheduled?: boolean }).scheduled ? " on schedule" : "";
  const label = log.entityLabel ? `“${log.entityLabel}”` : "";
  return `${who} ${verb}${what ? ` ${what}` : ""} ${label}${scheduled}`.replace(/\s+/g, " ").trim();
}
