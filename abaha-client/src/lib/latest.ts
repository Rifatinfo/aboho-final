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
  /** Has a video anywhere (also one embedded in the text); such stories never fill the list. */
  hasVideo: boolean;
  href: string | null;
};

/** The home সর্বশেষ section shows articles only. */
export const HOME_LATEST_TYPES: CmsContentType[] = ["ARTICLE"];

/** Rows in the list beside the home section's lead (the lead is chosen in the CMS). */
export const HOME_LATEST_LIMIT = 5;

/** Extra newest articles to load, so the list still fills after skipping ones with a video. */
const VIDEO_SPARE = 5;

/** How many newest articles to load: the list, plus one to lead when no lead is pinned. */
export const homeLatestCount = (hasLead: boolean) => HOME_LATEST_LIMIT + (hasLead ? 0 : 1);

/**
 * The list's serials, set in the CMS (CMS › প্রচ্ছদ › সর্বশেষ — list, or the article's
 * "সর্বশেষ — serial"): the story at each serial (index 0 = serial 1), null where it is empty.
 */
export type LatestSlots = (LatestStory | null)[];

/**
 * Newest articles for the home section, without the pinned lead (by slug). Loads as many
 * extra as there are hero stories and serial stories, so the section can still be filled
 * after skipping them.
 */
export const homeLatestLoad = (hasLead: boolean, hero: number, fixed: number) => homeLatestCount(hasLead) + hero + fixed + VIDEO_SPARE;

export const homeLatestQuery = (hero: string[], leadId: string | undefined, hasLead: boolean, fixed = 0) =>
  `/content?types=${HOME_LATEST_TYPES.join(",")}&limit=${homeLatestLoad(hasLead, hero.length, fixed)}${leadId ? `&exclude=${encodeURIComponent(leadId)}` : ""}`;

/**
 * The section's stories. Stories given a serial keep that place in the list; the other
 * places get the newest articles without a video, those not in the hero slider first (hero
 * articles only fill places that would otherwise stay empty). Without a pinned lead, the
 * first of the newest articles comes first, to lead.
 */
export function pickHomeLatest(stories: LatestStory[], hero: string[], hasLead: boolean, slots: LatestSlots = []): LatestStory[] {
  const fixed = new Set(slots.flatMap((s) => (s ? [s.id] : [])));
  const inHero = new Set(hero);
  const free = stories.filter((s) => !fixed.has(s.id) && !s.hasVideo);
  const pool = [...free.filter((s) => !inHero.has(s.id)), ...free.filter((s) => inHero.has(s.id))];
  const picked = hasLead ? [] : pool.splice(0, 1);
  for (let i = 0; i < HOME_LATEST_LIMIT; i++) {
    const story = slots[i] ?? pool.shift();
    if (story) picked.push(story);
  }
  return picked;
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
    hasVideo: card.hasVideo ?? (card.type === "VIDEO" || card.type === "VIDEO_OPINION" || Boolean(card.youtubeId) || card.subtype === "video"),
    href: card.href,
  };
}
