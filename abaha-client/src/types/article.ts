export type ArticleFormat = 'প্রতিবেদন' | 'ফিচার' | 'ভিডিও তথ্য' | 'প্রবন্ধ';
export type ArticleRegion = 'জাতীয়' | 'সারাদেশ' | 'আন্তর্জাতিক';

/** Narration or podcast for a story, uploaded in the CMS. */
export type ArticleAudio = {
  url: string;
  /** Seconds. */
  duration?: number;
  /** Label shown on the player. */
  title?: string;
  mimeType?: string;
};

export type Article = {
  id: string;
  category: string;
  format: ArticleFormat;
  region: ArticleRegion;
  title: string;
  deck: string;
  author: string;
  /** Author photo, when the byline is an author profile that has one. */
  authorImage?: string;
  authorDesignation?: string;
  /** Columnist page, when the author has one. */
  authorHref?: string;
  time: string;
  publishedAt: string;
  image: string;
  caption: string;
  views: number;
  readMinutes: number;
  body: string[];
  quote?: string;
  /** Rich body from the CMS (headings, lists, images…); `body` stays the plain-paragraph fallback. */
  blocks?: import("./cms").CmsBody;
  audio?: ArticleAudio;
  /** This article's own animation, when it has one switched on. */
  interactive?: import("./cms").CmsInteractive | null;
};

export type NewsTab = {
  id: string;
  label: string;
  format?: ArticleFormat;
  region?: ArticleRegion;
};
