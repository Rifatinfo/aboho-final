// Base CMS data: role permissions, settings, the 22 categories, every page /
// route / section of the frontend, and the navigation menus. Idempotent: it only
// creates what is missing and never overwrites changes made in the admin portal.
//
// It lives in src (not prisma/) so the compiled server can run it: on a fresh
// database ensureCmsBase() builds the structure on startup, so content published
// in the admin appears on the site without a separate seed step.
import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import { DEFAULT_ROLE_PERMISSIONS } from "../constants/permissions.js";
import { MenuItemType, RouteKind, type Role } from "../../generated/prisma/enums.js";
import { categoryService } from "../modules/category/category.service.js";
import { SETTING_DEFAULTS } from "../modules/settings/settings.module.js";
import { SITE_STRUCTURE } from "../modules/structure/site-structure.js";
import { asJson } from "../utils/json.js";

/**
 * The 22 categories (বিষয়সমূহ) exactly as the frontend lists them in
 * abaha-client/src/constants/navigation.ts (`topics`), in the same order.
 */
export const TOPICS = [
  "বাংলাদেশ",
  "ইতিহাস",
  "বৈশ্বিক",
  "রাজনীতি",
  "সংস্কৃতি",
  "শিল্প ও সাহিত্য",
  "প্রযুক্তি ও বিজ্ঞান",
  "প্রকৃতি",
  "অর্থনীতি ও বাণিজ্য",
  "জীবন ও জীবিকা",
  "ধর্ম ও দর্শন",
  "শিক্ষা",
  "ফিল্ম ও মিডিয়া",
  "লাইফস্টাইল",
  "উদযাপন",
  "খেলাধুলা",
  "স্বাস্থ্য",
  "কৃষি",
  "ক্যারিয়ার",
  "ভোজন",
  "নারী",
  "শিশু",
];

const log = (message: string) => console.log(`  ${message}`);

export async function seedRolePermissions() {
  for (const [role, permissions] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    const existing = await prisma.rolePermission.findUnique({ where: { role: role as Role } });
    if (!existing) await prisma.rolePermission.create({ data: { role: role as Role, permissions } });
  }
  log("✔ Role permissions");
}

export async function seedSettings() {
  for (const [key, value] of Object.entries(SETTING_DEFAULTS)) {
    const existing = await prisma.setting.findUnique({ where: { key } });
    if (!existing) await prisma.setting.create({ data: { key, value: asJson(value) } });
  }
  log("✔ Site settings");
}

export async function seedStructure() {
  // Pages, routes and sections.
  for (const [pageIndex, def] of SITE_STRUCTURE.entries()) {
    const page =
      (await prisma.page.findUnique({ where: { key: def.key } })) ??
      (await prisma.page.create({
        data: { key: def.key, title: def.title, path: def.path, description: def.description, order: pageIndex },
      }));

    for (const [index, route] of def.routes.entries()) {
      const exists = await prisma.pageRoute.findUnique({ where: { pageId_key: { pageId: page.id, key: route.key } } });
      if (exists) continue;
      const isRoot = route.key === "root";
      const query = route.query ?? null;
      await prisma.pageRoute.create({
        data: {
          pageId: page.id,
          key: route.key,
          label: route.label,
          kind: isRoot ? RouteKind.ROOT : RouteKind.TAB,
          path: query ? `${def.path}?${new URLSearchParams(query).toString()}` : def.path,
          query: query ? asJson(query) : undefined,
          filter: route.filter ? asJson(route.filter) : undefined,
          order: index,
        },
      });
    }

    for (const [index, section] of def.sections.entries()) {
      const exists = await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: page.id, key: section.key } } });
      if (exists) continue;
      await prisma.pageSection.create({
        data: {
          pageId: page.id,
          key: section.key,
          name: section.name,
          description: section.description,
          layout: section.layout,
          allowedTypes: section.allowedTypes,
          routeKeys: section.routeKeys ?? [],
          maxItems: section.maxItems,
          ...(section.source && { source: section.source }),
          ...(section.sort && { sort: section.sort }),
          filter: section.filter ? asJson(section.filter) : undefined,
          order: index,
        },
      });
    }
  }
  log(`✔ ${SITE_STRUCTURE.length} pages with their routes and sections`);
}

export async function seedCategories() {
  let created = 0;
  for (const [order, name] of TOPICS.entries()) {
    // Matched by name so a re-run never duplicates a category (even if its slug was edited).
    const existing = await prisma.category.findFirst({ where: { name, parentId: null } });
    if (existing) continue;
    await prisma.category.create({ data: { name, slug: name, order } });
    created += 1;
  }
  // Every category (and subcategory) gets its /news?topic=<slug> route.
  const categories = await prisma.category.findMany();
  for (const category of categories) await categoryService.syncTopicRoute(prisma, category);
  log(`✔ ${TOPICS.length} categories (${created} new) with their topic routes`);
}

interface MenuSeedItem {
  label: string;
  /** Page path ("/news") or route path ("/news?tab=report") or a custom URL. */
  href: string;
  icon?: string;
  children?: MenuSeedItem[];
}

/** Mirrors abaha-client/src/constants/navigation.ts and components/footer/footer.ts. */
const MENUS: { key: string; name: string; description: string; items: MenuSeedItem[] }[] = [
  {
    key: "header-primary",
    name: "Header — main navigation",
    description: "The links in the bar under the logo.",
    items: [
      { label: "তথ্য", href: "/news" },
      { label: "ভিডিও", href: "/video" },
      { label: "ছবি", href: "/photo" },
      { label: "সম্পাদকীয়", href: "/opinion" },
      { label: "ফ্যাক্ট বিশ্লেষণ", href: "/fact-check" },
      { label: "বিশেষ চ্যাপ্টার", href: "/special" },
    ],
  },
  {
    key: "header-formats",
    name: "Header — ফরম্যাট menu",
    description: "The ফরম্যাট list in the menu panel; items with children open as dropdowns.",
    items: [
      {
        label: "তথ্য",
        href: "/news",
        children: [
          { label: "প্রতিবেদন", href: "/news?tab=report" },
          { label: "ফিচার", href: "/news?tab=feature" },
          { label: "ভিডিও তথ্য", href: "/news?tab=video" },
          { label: "প্রবন্ধ", href: "/news?tab=essay" },
        ],
      },
      {
        label: "ভিডিও",
        href: "/video",
        children: [
          { label: "ভিডিও ফিচার", href: "/video?cat=feature" },
          { label: "ফিলার", href: "/video?cat=filler" },
          { label: "কথন", href: "/video?cat=kothon" },
          { label: "এক্সপ্লেইনার", href: "/video?cat=explainer" },
          { label: "মাইক্রো ডকু", href: "/video?cat=microdoc" },
          { label: "ভিডিও স্টোরি", href: "/video?cat=story" },
          { label: "সাক্ষাৎকার", href: "/video?cat=interview" },
        ],
      },
      {
        label: "ছবি",
        href: "/photo",
        children: [
          { label: "আলোকচিত্র", href: "/photo?tab=photo" },
          { label: "ফটোকার্ড", href: "/photo?tab=card" },
          { label: "মন্তুব্য", href: "/photo?tab=comment" },
        ],
      },
      {
        label: "সম্পাদকীয়",
        href: "/opinion",
        children: [
          { label: "মতামত", href: "/opinion?tab=opinion" },
          { label: "ভিডিও মতামত", href: "/opinion?tab=video" },
        ],
      },
      {
        label: "ফ্যাক্ট বিশ্লেষণ",
        href: "/fact-check",
        children: [
          { label: "ফ্যাক্ট চেক", href: "/fact-check?tab=factcheck" },
          { label: "মিডিয়া ওয়াচ", href: "/fact-check?tab=media" },
          { label: "বিশ্লেষণ", href: "/fact-check?tab=analysis" },
          { label: "কেইস স্টাডিস", href: "/fact-check?tab=cases" },
        ],
      },
      { label: "বিশেষ চ্যাপ্টার", href: "/special" },
    ],
  },
  {
    key: "footer-about",
    name: "Footer — আবহ column",
    description: "First link column in the footer.",
    items: [
      { label: "প্রচ্ছদ", href: "/" },
      { label: "তথ্য", href: "/about" },
      { label: "সম্পাদকীয় নীতি", href: "/editorial-policy" },
      { label: "যোগাযোগ", href: "/contact" },
    ],
  },
  {
    key: "footer-support",
    name: "Footer — সহযোগিতা column",
    description: "Second link column in the footer.",
    items: [
      { label: "আমাদের টিম", href: "/team" },
      { label: "লেখা পাঠান", href: "/submit" },
      { label: "বিজ্ঞাপন দিন", href: "/advertise" },
      { label: "ক্যারিয়ার", href: "/careers" },
    ],
  },
  {
    key: "footer-legal",
    name: "Footer — legal links",
    description: "Links in the bottom bar of the footer.",
    items: [
      { label: "গোপনীয়তা নীতি", href: "/privacy" },
      { label: "ব্যবহারের শর্তাবলি", href: "/terms" },
    ],
  },
  {
    key: "social",
    name: "Social links",
    description: "Social network icons in the header menu and footer. The icon key picks the network logo.",
    items: [
      { label: "ফেসবুক", href: "#", icon: "facebook" },
      { label: "ইউটিউব", href: "#", icon: "youtube" },
      { label: "এক্স", href: "#", icon: "x" },
      { label: "ইনস্টাগ্রাম", href: "#", icon: "instagram" },
      { label: "টিকটক", href: "#", icon: "tiktok" },
      { label: "লিংকডইন", href: "#", icon: "linkedin" },
    ],
  },
];

export async function seedMenus() {
  const pages = await prisma.page.findMany({ select: { id: true, path: true } });
  const routes = await prisma.pageRoute.findMany({ select: { id: true, path: true } });

  const target = (href: string) => {
    const page = pages.find((p) => p.path === href);
    if (page) return { type: MenuItemType.PAGE, pageId: page.id };
    const route = routes.find((r) => r.path === href);
    if (route) return { type: MenuItemType.ROUTE, routeId: route.id };
    return { type: MenuItemType.CUSTOM, url: href };
  };

  for (const def of MENUS) {
    const existing = await prisma.menu.findUnique({ where: { key: def.key } });
    if (existing) continue;
    const menu = await prisma.menu.create({ data: { key: def.key, name: def.name, description: def.description } });
    for (const [order, item] of def.items.entries()) {
      const parent = await prisma.menuItem.create({
        data: { menuId: menu.id, label: item.label, icon: item.icon ?? null, order, ...target(item.href) },
      });
      for (const [childOrder, child] of (item.children ?? []).entries()) {
        await prisma.menuItem.create({
          data: { menuId: menu.id, parentId: parent.id, label: child.label, order: childOrder, ...target(child.href) },
        });
      }
    }
  }
  log(`✔ ${MENUS.length} menus`);
}

export async function seedCmsBase() {
  log("Seeding CMS structure…");
  await seedRolePermissions();
  await seedSettings();
  await seedStructure();
  await seedCategories();
  await seedMenus();
}

/**
 * On startup: a database without any pages has never been seeded (a fresh
 * deployment), so the frontend would get "Page not found" for every page and
 * show nothing. Build the base structure once. A database that already has
 * pages is left alone, so nothing removed in the admin portal comes back.
 * A failure is logged, never fatal: the API still starts.
 */
export async function ensureCmsBase() {
  try {
    if ((await prisma.page.count()) > 0) return;
    logger.info("No CMS pages found: creating the base site structure");
    await seedCmsBase();
    logger.info("CMS base structure ready");
  } catch (error) {
    logger.error({ err: error }, "Could not create the CMS base structure; run `npm run cms:seed-base`");
  }
}
