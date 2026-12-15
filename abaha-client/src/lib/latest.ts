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
