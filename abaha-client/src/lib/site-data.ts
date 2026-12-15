import { STATIC_SITE_DATA, type SiteData } from "@/components/providers/site-data";
import { topics as TOPICS, type NavGroup, type NavLink, type SocialId } from "@/constants/navigation";
import type { CmsCategoryNode, CmsMenuNode } from "@/types/cms";
import { getSite, listContent } from "./cms";
import { LATEST_LIMIT, LATEST_TYPES, toLatestItem } from "./latest";

const SOCIAL_IDS: SocialId[] = ["facebook", "youtube", "x", "instagram", "tiktok", "linkedin"];

const link = (node: CmsMenuNode): NavLink => ({ label: node.label, href: node.url ?? "#" });

/**
 * The বিষয়সমূহ list is the site's fixed set of 22 topics (constants/navigation.ts),
 * in that order. A topic links to its CMS category when one with the same name
 * exists; other CMS categories don't appear in the menu.
 */
function menuTopics(categories: CmsCategoryNode[]): NavLink[] {
  const cmsHref = new Map<string, string>();
  const add = (list: CmsCategoryNode[]) =>
    list.forEach((c) => {
      if (!cmsHref.has(c.name.trim())) cmsHref.set(c.name.trim(), c.href);
      add(c.children);
    });
  add(categories);
  // From constants directly: STATIC_SITE_DATA lives in a "use client" module, so on the server it is only a reference.
  return TOPICS.map((t) => ({ label: t.label, href: cmsHref.get(t.label) ?? t.href }));
}

/**
 * Header/footer data from the CMS (menus, categories, settings, latest news).
 * Each piece falls back to what the site shipped with if the CMS can't be
 * reached, or if that menu doesn't exist.
 */
export async function loadSiteData(): Promise<SiteData> {
  const [siteResult, latestResult] = await Promise.all([getSite(), listContent({ types: LATEST_TYPES, limit: LATEST_LIMIT })]);
  if (!siteResult.ok) return STATIC_SITE_DATA;
  const { menus, categories, settings } = siteResult.data;
  const menu = (key: string) => menus[key];
  const fallback = STATIC_SITE_DATA;

  const formats: NavGroup[] | undefined = menu("header-formats")?.map((node) => ({
    id: node.id,
    label: node.label,
    href: node.url ?? "#",
    children: node.children.map(link),
  }));

  const socials = menu("social")
    ?.filter((n) => n.icon && SOCIAL_IDS.includes(n.icon as SocialId))
    .map((n) => ({ ...link(n), id: n.icon as SocialId }));

  const footer = [
    { key: "footer-about", title: "আবহ" },
    { key: "footer-support", title: "সহযোগিতা" },
  ].map((col, i) => ({ title: col.title, links: menu(col.key)?.map(link) ?? fallback.footerColumns[i]!.links }));

  return {
    primaryNav: menu("header-primary")?.map(link) ?? fallback.primaryNav,
    categories: formats ?? fallback.categories,
    topics: menuTopics(categories),
    // সর্বশেষ: the newest stories of every type (the menus refresh it again when opened).
    latest: latestResult.ok && latestResult.data.items.length ? latestResult.data.items.map(toLatestItem) : fallback.latest,
    socials: socials ?? fallback.socials,
    footerColumns: footer,
    legalLinks: menu("footer-legal")?.map(link) ?? fallback.legalLinks,
    contact: { email: settings.contact.email, address: settings.contact.address, phone: settings.contact.phone },
    site: {
      name: settings.site.name,
      tagline: settings.site.tagline,
      copyright: settings.site.copyright,
      telegramUrl: settings.site.telegramUrl ?? fallback.site.telegramUrl,
      telegramLabel: settings.site.telegramLabel ?? fallback.site.telegramLabel,
      logoUrl: settings.site.logo?.url ?? null,
    },
  };
}
