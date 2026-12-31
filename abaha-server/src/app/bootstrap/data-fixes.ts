import { ContentType, MenuItemType, Role, SectionSource } from "../../generated/prisma/enums.js";
import { invalidatePermissionCache } from "../utils/permissions.js";
import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import { notifyFrontend } from "../utils/revalidate.js";
import { asJson } from "../utils/json.js";
import {
  EDITORIAL_LEAD_DESCRIPTION,
  EDITORIAL_LEAD_LAYOUT,
  EDITORIAL_LEAD_NAME,
  HERO_DESCRIPTION,
  HERO_LAYOUT,
  HERO_NAME,
  HERO_SLIDES,
  LATEST_LEAD_DESCRIPTION,
  LATEST_LIST_DESCRIPTION,
  LATEST_LIST_FILTER,
  LATEST_LIST_KEY,
  LATEST_LIST_TYPES,
  SITE_STRUCTURE,
} from "../modules/structure/site-structure.js";

/**
 * One-time corrections to data that an older version of the app saved with
 * values that have since changed (labels, default links). Code changes alone
 * don't reach a database that already exists, so applyDataFixes() runs them on
 * startup.
 *
 * - Each fix runs once per database; the ids of applied fixes are stored in the
 *   settings table (DONE_KEY, a key the settings API ignores), so a value
 *   changed back by hand in the admin portal later is never overwritten again.
 * - Each fix only replaces the exact old default, never a value someone edited.
 */
const DONE_KEY = "_applied-data-fixes";

type Fix = { id: string; describe: string; run: () => Promise<string[]> };

const OLD_NEWS_DESCRIPTION = "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও সংবাদ — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।";
const NEW_NEWS_DESCRIPTION = "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও তথ্য — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।";

const NEWS_SECTION_NAMES: [string, string][] = [
  ["খবর — lead", "তথ্য — lead"],
  ["খবর — বিশেষ", "তথ্য — বিশেষ"],
  ["খবর — grid", "তথ্য — grid"],
  ["আরও খবর grid", "আরও তথ্য grid"],
];

/** The /news section: "খবর" → "তথ্য", and the "ভিডিও সংবাদ" format → "ভিডিও তথ্য". */
export async function renameNewsLabels(): Promise<string[]> {
  const news = await prisma.page.findUnique({ where: { key: "news" } });
  if (!news) return ["no /news page yet (it is created with the new names)"];
  const counts: [string, number][] = [
    ["page title", (await prisma.page.updateMany({ where: { id: news.id, title: "খবর" }, data: { title: "তথ্য" } })).count],
    [
      "page description",
      (await prisma.page.updateMany({ where: { id: news.id, description: OLD_NEWS_DESCRIPTION }, data: { description: NEW_NEWS_DESCRIPTION } }))
        .count,
    ],
    [
      "tab সব খবর",
      (await prisma.pageRoute.updateMany({ where: { pageId: news.id, key: "root", label: "সব খবর" }, data: { label: "সব তথ্য" } })).count,
    ],
    [
      "tab ভিডিও সংবাদ",
      (await prisma.pageRoute.updateMany({ where: { pageId: news.id, key: "video", label: "ভিডিও সংবাদ" }, data: { label: "ভিডিও তথ্য" } }))
        .count,
    ],
    [
      "menu items",
      (await prisma.menuItem.updateMany({ where: { label: "খবর", OR: [{ pageId: news.id }, { url: "/news" }] }, data: { label: "তথ্য" } }))
        .count + (await prisma.menuItem.updateMany({ where: { label: "ভিডিও সংবাদ" }, data: { label: "ভিডিও তথ্য" } })).count,
    ],
  ];
  let sections = 0;
  for (const [from, to] of NEWS_SECTION_NAMES) sections += (await prisma.pageSection.updateMany({ where: { name: from }, data: { name: to } })).count;
  counts.push(["section names", sections]);
  return counts.map(([what, count]) => `${what}: ${count} updated`);
}

const CONTACT_REPLACEMENTS: { key: string; field: string; from: string; to: string }[] = [
  { key: "site", field: "telegramUrl", from: "https://t.me/abahunews", to: "https://t.me/abohonews" },
  { key: "contact", field: "email", from: "info@abaha.net", to: "info@aboho.net" },
];

/** The footer's Telegram link (t.me/abahunews → abohonews) and contact email (abaha.net → aboho.net). */
export async function updateContactSettings(): Promise<string[]> {
  const lines: string[] = [];
  for (const { key, field, from, to } of CONTACT_REPLACEMENTS) {
    const value = (await prisma.setting.findUnique({ where: { key } }))?.value;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      lines.push(`${key}.${field}: no saved setting (the default ${to} is used)`);
      continue;
    }
    const current = (value as Record<string, unknown>)[field];
    if (current !== from) {
      lines.push(`${key}.${field}: left as ${JSON.stringify(current)}`);
      continue;
    }
    await prisma.setting.update({ where: { key }, data: { value: asJson({ ...value, [field]: to }) } });
    lines.push(`${key}.${field}: ${from} → ${to}`);
  }
  return lines;
}

/** The footer's তথ্য link: from the /news page to the new /about page. Only the untouched default item moves. */
export async function pointFooterAboutLink(): Promise<string[]> {
  const menu = await prisma.menu.findUnique({ where: { key: "footer-about" } });
  if (!menu) return ["no footer-about menu yet (it is created with the new link)"];
  const news = await prisma.page.findUnique({ where: { key: "news" }, select: { id: true } });
  const { count } = await prisma.menuItem.updateMany({
    where: {
      menuId: menu.id,
      label: "তথ্য",
      OR: [...(news ? [{ type: MenuItemType.PAGE, pageId: news.id }] : []), { type: MenuItemType.CUSTOM, url: "/news" }],
    },
    data: { type: MenuItemType.CUSTOM, url: "/about", pageId: null, routeId: null, categoryId: null },
  });
  return [`footer তথ্য link: ${count} updated`];
}

/** The footer's সম্পাদকীয় নীতি link: from the "#" placeholder to the new /editorial-policy page. */
export async function pointFooterPolicyLink(): Promise<string[]> {
  const menu = await prisma.menu.findUnique({ where: { key: "footer-about" } });
  if (!menu) return ["no footer-about menu yet (it is created with the new link)"];
  const { count } = await prisma.menuItem.updateMany({
    where: { menuId: menu.id, label: "সম্পাদকীয় নীতি", type: MenuItemType.CUSTOM, OR: [{ url: "#" }, { url: null }, { url: "" }] },
    data: { url: "/editorial-policy" },
  });
  return [`footer সম্পাদকীয় নীতি link: ${count} updated`];
}

/** The footer's যোগাযোগ link: from the "#" placeholder to the new /contact page. */
export async function pointFooterContactLink(): Promise<string[]> {
  const menu = await prisma.menu.findUnique({ where: { key: "footer-about" } });
  if (!menu) return ["no footer-about menu yet (it is created with the new link)"];
  const { count } = await prisma.menuItem.updateMany({
    where: { menuId: menu.id, label: "যোগাযোগ", type: MenuItemType.CUSTOM, OR: [{ url: "#" }, { url: null }, { url: "" }] },
    data: { url: "/contact" },
  });
  return [`footer যোগাযোগ link: ${count} updated`];
}

/** Footer "সহযোগিতা" column: আমাদের টিম, লেখা পাঠান, বিজ্ঞাপন দিন, ক্যারিয়ার were "#" placeholders until their pages existed. */
export async function pointFooterSupportLinks(): Promise<string[]> {
  const menu = await prisma.menu.findUnique({ where: { key: "footer-support" } });
  if (!menu) return ["no footer-support menu yet (it is created with the new links)"];
  const targets: [string, string][] = [
    ["আমাদের টিম", "/team"],
    ["লেখা পাঠান", "/submit"],
    ["বিজ্ঞাপন দিন", "/advertise"],
    ["ক্যারিয়ার", "/careers"],
  ];
  const lines: string[] = [];
  for (const [label, url] of targets) {
    const { count } = await prisma.menuItem.updateMany({
      where: { menuId: menu.id, label, type: MenuItemType.CUSTOM, OR: [{ url: "#" }, { url: null }, { url: "" }] },
      data: { url },
    });
    lines.push(`footer ${label} link: ${count} updated`);
  }
  return lines;
}

const EDITOR_PORTAL_PERMISSIONS = ["writers.manage", "reviews.manage"];

/**
 * The writer portal's permissions are in the Editor defaults, but an Editor role row saved before
 * they existed doesn't have them, so editors could neither create writer accounts nor review.
 * Adds only these two; everything else on the row stays as the admin set it.
 */
export async function grantEditorPortalPermissions(): Promise<string[]> {
  const row = await prisma.rolePermission.findUnique({ where: { role: Role.EDITOR } });
  if (!row) return ["no saved Editor role (the defaults, which include these, are used)"];
  const missing = EDITOR_PORTAL_PERMISSIONS.filter((p) => !row.permissions.includes(p));
  if (missing.length === 0) return ["Editor already has writers.manage and reviews.manage"];
  await prisma.rolePermission.update({ where: { role: Role.EDITOR }, data: { permissions: [...row.permissions, ...missing] } });
  invalidatePermissionCache();
  return [`Editor granted: ${missing.join(", ")}`];
}

/**
 * The home hero became a slider: its section holds up to HERO_SLIDES stories instead of one, and
 * the "related stories" row under it was removed from the site, so its section is hidden (it would
 * otherwise keep auto-filling three stories that the sections below then skip). Only the old
 * defaults are replaced; the hidden section keeps its placements in case it is shown again.
 */
export async function makeHeroSlider(): Promise<string[]> {
  const home = await prisma.page.findUnique({ where: { key: "home" } });
  if (!home) return ["no home page yet (it is created with the slider settings)"];
  const hero = { pageId: home.id, key: "hero" };
  const slides = await prisma.pageSection.updateMany({ where: { ...hero, maxItems: 1 }, data: { maxItems: HERO_SLIDES } });
  const name = await prisma.pageSection.updateMany({ where: { ...hero, name: "Hero — lead story" }, data: { name: HERO_NAME } });
  const copy = await prisma.pageSection.updateMany({
    where: { ...hero, description: "Full-width lead story at the very top of the site, over a large photo." },
    data: { description: HERO_DESCRIPTION, layout: HERO_LAYOUT },
  });
  const related = await prisma.pageSection.updateMany({ where: { pageId: home.id, key: "hero-related", isVisible: true }, data: { isVisible: false } });
  return [`hero slides: ${slides.count}`, `hero name: ${name.count}`, `hero description: ${copy.count}`, `hero-related hidden: ${related.count}`];
}

/**
 * Adds the home page's "সর্বশেষ — lead" section (the article chosen for the big
 * card on the left of সর্বশেষ) right after the hero. Sections below move down
 * one place; their relative order is kept. Nothing else about them changes.
 */
export async function addLatestLeadSection(): Promise<string[]> {
  const home = await prisma.page.findUnique({ where: { key: "home" } });
  if (!home) return ["no home page yet (it is created with the section)"];
  const def = SITE_STRUCTURE.find((p) => p.key === "home")?.sections.find((x) => x.key === "latest-lead");
  if (!def) return ["section definition missing"];
  if (await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: home.id, key: def.key } } })) return ["already there"];
  const hero = await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: home.id, key: "hero" } }, select: { order: true } });
  const order = (hero?.order ?? -1) + 1;
  const [moved] = await prisma.$transaction([
    prisma.pageSection.updateMany({ where: { pageId: home.id, order: { gte: order } }, data: { order: { increment: 1 } } }),
    prisma.pageSection.create({
      data: {
        pageId: home.id,
        key: def.key,
        name: def.name,
        description: def.description,
        layout: def.layout,
        allowedTypes: def.allowedTypes,
        routeKeys: def.routeKeys ?? [],
        maxItems: def.maxItems,
        ...(def.source && { source: def.source }),
        order,
      },
    }),
  ]);
  return [`created at position ${order}`, `sections moved down: ${moved.count}`];
}

/**
 * The সর্বশেষ lead shows only what is pinned (the public site falls back to the
 * newest article), so it no longer takes the newest article away from the
 * তথ্য sections below it.
 */
export async function makeLatestLeadManual(): Promise<string[]> {
  const home = await prisma.page.findUnique({ where: { key: "home" } });
  if (!home) return ["no home page yet"];
  const updated = await prisma.pageSection.updateMany({
    where: { pageId: home.id, key: "latest-lead", source: SectionSource.HYBRID },
    data: { source: SectionSource.MANUAL },
  });
  return [`latest-lead set to pinned only: ${updated.count}`];
}

/**
 * The home সম্পাদকীয় lead becomes an opinion piece chosen in the CMS, shown in
 * the editorial layout. It used to hold a video talk; videos placed there are
 * taken out of this one slot (they stay published and keep their other places).
 */
export async function makeEditorialLeadPickable(): Promise<string[]> {
  const home = await prisma.page.findUnique({ where: { key: "home" } });
  if (!home) return ["no home page yet"];
  const section = await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: home.id, key: "editorial-lead" } } });
  if (!section) return ["no editorial-lead section"];
  const [removed] = await prisma.$transaction([
    prisma.contentPlacement.deleteMany({ where: { sectionId: section.id, content: { type: { not: ContentType.OPINION } } } }),
    prisma.pageSection.update({
      where: { id: section.id },
      data: {
        allowedTypes: [ContentType.OPINION],
        source: SectionSource.MANUAL,
        name: EDITORIAL_LEAD_NAME,
        description: EDITORIAL_LEAD_DESCRIPTION,
        layout: EDITORIAL_LEAD_LAYOUT,
      },
    }),
  ]);
  return [`non-opinion placements removed from the slot: ${removed.count}`, "editorial-lead: opinion only, pinned only"];
}

const OLD_LATEST_LEAD_DESCRIPTION =
  "The big story on the left of সর্বশেষ, under the hero. Pin an article to choose it; with nothing pinned, the newest article shows. The list beside it always shows the newest articles.";

/**
 * Adds the home page's "সর্বশেষ — list" section right after the সর্বশেষ lead: the
 * articles given a serial (1–5) for the list beside the lead. Sections below move
 * down one place; their relative order is kept. The lead's description no longer
 * says the list is always the newest articles (only if it was never edited).
 */
export async function addLatestListSection(): Promise<string[]> {
  const home = await prisma.page.findUnique({ where: { key: "home" } });
  if (!home) return ["no home page yet (it is created with the section)"];
  const def = SITE_STRUCTURE.find((p) => p.key === "home")?.sections.find((x) => x.key === LATEST_LIST_KEY);
  if (!def) return ["section definition missing"];
  const lead = await prisma.pageSection.updateMany({
    where: { pageId: home.id, key: "latest-lead", description: OLD_LATEST_LEAD_DESCRIPTION },
    data: { description: LATEST_LEAD_DESCRIPTION },
  });
  if (await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: home.id, key: def.key } } })) return ["already there"];
  const after =
    (await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: home.id, key: "latest-lead" } }, select: { order: true } })) ??
    (await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: home.id, key: "hero" } }, select: { order: true } }));
  const order = (after?.order ?? -1) + 1;
  const [moved] = await prisma.$transaction([
    prisma.pageSection.updateMany({ where: { pageId: home.id, order: { gte: order } }, data: { order: { increment: 1 } } }),
    prisma.pageSection.create({
      data: {
        pageId: home.id,
        key: def.key,
        name: def.name,
        description: def.description,
        layout: def.layout,
        allowedTypes: def.allowedTypes,
        routeKeys: def.routeKeys ?? [],
        maxItems: def.maxItems,
        ...(def.source && { source: def.source }),
        ...(def.filter && { filter: asJson(def.filter) }),
        order,
      },
    }),
  ]);
  return [`created at position ${order}`, `sections moved down: ${moved.count}`, `lead description updated: ${lead.count}`];
}

/**
 * The সর্বশেষ list takes any text story (news, opinion, analysis, …), never one with a
 * video. For databases that created the section while it still took articles only.
 */
export async function openLatestListToTextStories(): Promise<string[]> {
  const home = await prisma.page.findUnique({ where: { key: "home" } });
  if (!home) return ["no home page yet"];
  const updated = await prisma.pageSection.updateMany({
    where: { pageId: home.id, key: LATEST_LIST_KEY },
    data: { allowedTypes: LATEST_LIST_TYPES, filter: asJson(LATEST_LIST_FILTER), description: LATEST_LIST_DESCRIPTION },
  });
  return [`latest-list: text stories, no video: ${updated.count}`];
}

/** In order; never change an id once released (it is what marks a fix as done). */
const FIXES: Fix[] = [
  { id: "2026-12-news-to-tottho", describe: "Rename খবর → তথ্য and ভিডিও সংবাদ → ভিডিও তথ্য", run: renameNewsLabels },
  { id: "2026-12-contact-aboho", describe: "Update Telegram link and contact email to aboho", run: updateContactSettings },
  { id: "2026-12-footer-about-page", describe: "Point the footer তথ্য link to /about", run: pointFooterAboutLink },
  { id: "2026-12-footer-policy-page", describe: "Point the footer সম্পাদকীয় নীতি link to /editorial-policy", run: pointFooterPolicyLink },
  { id: "2026-12-footer-contact-page", describe: "Point the footer যোগাযোগ link to /contact", run: pointFooterContactLink },
  { id: "2026-12-footer-support-pages", describe: "Point the footer টিম/লেখা/বিজ্ঞাপন/ক্যারিয়ার links to their pages", run: pointFooterSupportLinks },
  { id: "2026-12-editor-writer-portal", describe: "Give the Editor role the writer-portal permissions", run: grantEditorPortalPermissions },
  { id: "2026-12-hero-slider", describe: "Let the home hero hold several stories and hide the removed related row", run: makeHeroSlider },
  { id: "2026-12-latest-lead", describe: "Add the home সর্বশেষ lead section (an article chosen in the CMS)", run: addLatestLeadSection },
  { id: "2026-12-latest-lead-manual", describe: "Show only pinned stories in the home সর্বশেষ lead", run: makeLatestLeadManual },
  { id: "2026-12-editorial-lead-pick", describe: "Let the CMS choose the home সম্পাদকীয় lead (an opinion piece)", run: makeEditorialLeadPickable },
  { id: "2026-12-latest-list", describe: "Add the home সর্বশেষ list section (articles at serials 1–5)", run: addLatestListSection },
  { id: "2026-12-latest-list-text", describe: "Let any text story (no video) take a সর্বশেষ serial", run: openLatestListToTextStories },
];

/**
 * Runs the fixes this database hasn't had yet. Failures are logged, never fatal: the API still starts.
 * The fixes write with Prisma directly, not through the admin API, so afterwards the public site is
 * told to drop its cached CMS data the same way an admin edit does — otherwise every page keeps
 * showing what it cached before (old footer links, labels…) until it happens to revalidate.
 */
export async function applyDataFixes() {
  let applied = 0;
  try {
    const row = await prisma.setting.findUnique({ where: { key: DONE_KEY } });
    const done = new Set(Array.isArray(row?.value) ? row.value.filter((v): v is string => typeof v === "string") : []);
    for (const fix of FIXES) {
      if (done.has(fix.id)) continue;
      const lines = await fix.run();
      done.add(fix.id);
      const value = asJson([...done]);
      await prisma.setting.upsert({ where: { key: DONE_KEY }, update: { value }, create: { key: DONE_KEY, value } });
      logger.info({ fix: fix.id, result: lines }, `Data fix applied: ${fix.describe}`);
      applied++;
    }
  } catch (error) {
    logger.error({ err: error }, "Could not apply the data fixes; they will be retried on the next start");
  } finally {
    if (applied > 0) notifyFrontend();
  }
}
