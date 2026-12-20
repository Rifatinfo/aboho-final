/** Sidebar icons: 3D artwork from the site's brand assets, trimmed to 64px WebP. */
const navIcon = (name: string) => `/icons/nav/${name}.webp`;

export interface NavItem {
  label: string;
  href: string;
  /** Path of the item's icon image (public/icons/nav). */
  icon: string;
  permission?: string;
  /** Shown when the user has any of these permissions. */
  anyPermission?: string[];
  /** A live count next to the label. */
  badge?: "chat";
  /** Extra paths that should highlight this item. */
  match?: string[];
  children?: { label: string; href: string; permission?: string }[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/admin/dashboard", icon: navIcon("dashboard"), permission: "dashboard.view" }],
  },
  {
    label: "Content",
    items: [
      {
        label: "Content",
        href: "/admin/content",
        icon: navIcon("content"),
        permission: "content.view",
        children: [
          { label: "All content", href: "/admin/content" },
          { label: "Create content", href: "/admin/content/create", permission: "content.create" },
          { label: "Drafts", href: "/admin/content/drafts" },
          { label: "Scheduled", href: "/admin/content/scheduled" },
          { label: "Published", href: "/admin/content/published" },
          { label: "Archived", href: "/admin/content/archived" },
        ],
      },
      { label: "Media library", href: "/admin/media", icon: navIcon("media-library"), permission: "media.view" },
      { label: "Authors", href: "/admin/authors", icon: navIcon("authors") },
    ],
  },
  {
    label: "Editorial",
    items: [
      { label: "Review queue", href: "/admin/reviews", icon: navIcon("content"), permission: "reviews.manage" },
      { label: "Writers", href: "/admin/writers", icon: navIcon("authors"), permission: "writers.manage" },
      { label: "Messages", href: "/admin/messages", icon: navIcon("messages"), anyPermission: ["reviews.manage", "writers.manage"], badge: "chat" },
      { label: "Inbox", href: "/admin/inbox", icon: navIcon("seo") },
    ],
  },
  {
    label: "Website structure",
    items: [
      { label: "Categories", href: "/admin/categories", icon: navIcon("categories") },
      { label: "Subcategories", href: "/admin/subcategories", icon: navIcon("subcategories") },
      { label: "Pages", href: "/admin/pages", icon: navIcon("pages") },
      { label: "Routes", href: "/admin/routes", icon: navIcon("routes") },
      { label: "Sections", href: "/admin/sections", icon: navIcon("sections") },
      { label: "Site map", href: "/admin/navigation", icon: navIcon("sitemap") },
    ],
  },
  {
    label: "Presentation",
    items: [
      { label: "Menus", href: "/admin/menus", icon: navIcon("menus"), permission: "menus.manage" },
      { label: "SEO", href: "/admin/seo", icon: navIcon("seo"), permission: "seo.manage" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users", href: "/admin/users", icon: navIcon("users"), permission: "users.manage" },
      { label: "Roles & permissions", href: "/admin/roles", icon: navIcon("roles-permissions") },
      { label: "Activity logs", href: "/admin/activity-logs", icon: navIcon("activity-logs"), permission: "logs.view" },
      { label: "Settings", href: "/admin/settings", icon: navIcon("settings") },
    ],
  },
];

/** Human labels for breadcrumb segments. */
export const SEGMENT_LABELS: Record<string, string> = {
  admin: "Admin",
  dashboard: "Dashboard",
  content: "Content",
  create: "Create",
  edit: "Edit",
  drafts: "Drafts",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
  media: "Media library",
  upload: "Upload",
  authors: "Authors",
  categories: "Categories",
  subcategories: "Subcategories",
  pages: "Pages",
  routes: "Routes",
  sections: "Sections",
  navigation: "Site map",
  menus: "Menus",
  seo: "SEO",
  users: "Users",
  roles: "Roles & permissions",
  "activity-logs": "Activity logs",
  settings: "Settings",
  profile: "Profile",
  reviews: "Review queue",
  writers: "Writers",
  inbox: "Inbox",
  messages: "Messages",
};
