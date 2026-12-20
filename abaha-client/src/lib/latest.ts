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

/** The home section's lead story plus its list. */
export const HOME_LATEST_LIMIT = 6;

/** Newest stories for the home section, leaving out the hero story (by slug). */
export const homeLatestQuery = (exclude?: string) =>
  `/content?types=${LATEST_TYPES.join(",")}&limit=${HOME_LATEST_LIMIT}${exclude ? `&exclude=${encodeURIComponent(exclude)}` : ""}`;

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
