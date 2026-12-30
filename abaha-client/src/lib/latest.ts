import type { CmsCard, CmsContentType } from "@/types/cms";

/** One row of the menu's সর্বশেষ list. */
export type LatestItem = { title: string; category: string; time: string; image: string; href?: string };

/**
 * The story types that can appear in সর্বশেষ: everything with its own page.
 * Photo cards (stat/quote cards) and photo comments are left out because they
 * aren't stories on their own.
 */
export const LATEST_TYPES: CmsContentType[] = [
  "ARTICLE",
  "OPINION",
  "VIDEO",
  "VIDEO_OPINION",
  "PHOTO_STORY",
  "FACT_CHECK",
  "ANALYSIS",
  "MEDIA_WATCH",
  "INVESTIGATION",
  "CHAPTER",
];

export const LATEST_LIMIT = 3;

/** Query string for the newest published stories, newest first. */
export const LATEST_QUERY = `/content?types=${LATEST_TYPES.join(",")}&limit=${LATEST_LIMIT}`;

export function toLatestItem(card: CmsCard): LatestItem {
  return {
    title: card.title,
    category: card.kicker,
    time: card.timeAgo,
    image: card.thumbnail?.url ?? card.image?.url ?? "",
    href: card.href ?? undefined,
  };
}

/** A story in the home page's সর্বশেষ section. */
export type LatestStory = {
  id: string;
  title: string;
  kicker: string;
  excerpt: string | null;
  image: string;
  thumb: string;
  author: string | null;
  /** The API's label ("১০ মিনিট আগে", or a date for older stories). */
  timeAgo: string;
  publishedAt: string;
  /** "১৫ ডিসেম্বর ২০২৬" */
  dateLabel: string;
  type: CmsContentType;
  duration: string | null;
  isVideo: boolean;
  href: string | null;
};

/** The home সর্বশেষ section shows articles only. */
export const HOME_LATEST_TYPES: CmsContentType[] = ["ARTICLE"];

/** Rows in the list beside the home section's lead (the lead is chosen in the CMS). */
export const HOME_LATEST_LIMIT = 5;

/** How many newest articles to load: the list, plus one to lead when no lead is pinned. */
export const homeLatestCount = (hasLead: boolean) => HOME_LATEST_LIMIT + (hasLead ? 0 : 1);

/**
 * Newest articles for the home section, without the pinned lead (by slug). Loads as many
 * extra as there are hero stories, so the section can still be filled after skipping them.
 */
export const homeLatestQuery = (hero: string[], leadId: string | undefined, hasLead: boolean) =>
  `/content?types=${HOME_LATEST_TYPES.join(",")}&limit=${homeLatestCount(hasLead) + hero.length}${leadId ? `&exclude=${encodeURIComponent(leadId)}` : ""}`;

/**
 * The section's stories: articles that are not in the hero slider first (newest first);
 * hero articles only fill the rows that would otherwise stay empty, at the end.
 */
export function pickHomeLatest(stories: LatestStory[], hero: string[], hasLead: boolean): LatestStory[] {
  const inHero = new Set(hero);
  const fresh = stories.filter((s) => !inHero.has(s.id));
  const fill = stories.filter((s) => inHero.has(s.id));
  return [...fresh, ...fill].slice(0, homeLatestCount(hasLead));
}

export function toLatestStory(card: CmsCard): LatestStory {
  const duration = typeof card.data.duration === "string" && card.data.duration.trim() ? card.data.duration.trim() : null;
  return {
    id: card.slug,
    title: card.title,
    kicker: card.kicker,
    excerpt: card.excerpt ?? card.description ?? null,
    image: card.image?.url ?? card.thumbnail?.url ?? "",
    thumb: card.thumbnail?.url ?? card.image?.url ?? "",
    author: card.byline ?? card.author?.name ?? null,
    timeAgo: card.timeAgo,
    publishedAt: card.publishedAt,
    dateLabel: card.dateLabel,
    type: card.type,
    duration,
    isVideo: card.type === "VIDEO" || card.type === "VIDEO_OPINION" || Boolean(card.youtubeId),
    href: card.href,
  };
}
