// Shapes returned by the CMS public API (abaha-server /api/v1/public).

export interface CmsImage {
  id: string;
  url: string;
  alt: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
}

export interface CmsAuthor {
  id: string;
  slug: string;
  name: string;
  designation: string | null;
  column: string | null;
  bio?: string | null;
  avatar: CmsImage | null;
  isColumnist?: boolean;
  latest?: { title: string; slug: string } | null;
}

export type CmsContentType =
  | "ARTICLE"
  | "VIDEO"
  | "PHOTO_STORY"
  | "PHOTO_CARD"
  | "PHOTO_COMMENT"
  | "OPINION"
  | "VIDEO_OPINION"
  | "FACT_CHECK"
  | "INVESTIGATION"
  | "MEDIA_WATCH"
  | "ANALYSIS"
  | "CASE_STUDY"
  | "INVESTIGATIVE_REPORT"
  | "CHAPTER"
  | "BANNER";

export interface CmsCard {
  id: string;
  slug: string;
  type: CmsContentType;
  subtype: string | null;
  subtypeLabel: string | null;
  kicker: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  description: string | null;
  category: { id: string; name: string; slug: string } | null;
  subcategory: { id: string; name: string; slug: string } | null;
  author: CmsAuthor | null;
  byline: string | null;
  image: CmsImage | null;
  imageCaption: string | null;
  thumbnail: CmsImage | null;
  videoUrl: string | null;
  youtubeId: string | null;
  /** A video type, the video article format, a video URL or a video embedded in the body. */
  hasVideo?: boolean;
  data: Record<string, unknown>;
  tags: string[];
  views: number;
  readMinutes: number | null;
  isFeatured: boolean;
  publishedAt: string;
  dateLabel: string;
  dateTimeLabel: string;
  timeAgo: string;
  href: string | null;
  galleryCount: number;
  galleryPreview: string[];
}

export type CmsBlock =
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "quote"; text: string; cite?: string }
  | { id: string; type: "list"; ordered: boolean; items: string[] }
  | { id: string; type: "image"; imageId: string; caption?: string; alt?: string; image: CmsImage | null }
  | { id: string; type: "embed"; url: string; caption?: string }
  | { id: string; type: "divider" };

/** The article body as written in the CMS editor (a TipTap / ProseMirror document). */
export interface CmsDocMark {
  type: string;
  attrs?: Record<string, unknown>;
}
export interface CmsDocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: CmsDocNode[];
  marks?: CmsDocMark[];
  text?: string;
}
export interface CmsDoc {
  type: "doc";
  content: CmsDocNode[];
}
/** A body is the editor's document; older responses used a list of blocks. */
export type CmsBody = CmsDoc | CmsBlock[];

export interface CmsSeo {
  title: string | null;
  description: string | null;
  keywords: string[];
  canonicalUrl: string | null;
  noIndex: boolean;
  ogImage: CmsImage | null;
}

/** The custom animation of one article: its script and stylesheets. */
export interface CmsInteractive {
  src: string;
  styles: string[];
}

export interface CmsDetail extends CmsCard {
  body: CmsBody;
  paragraphs: string[];
  gallery: { id: string; image: CmsImage | null; caption: string | null; alt: string | null }[];
  links: { label: string; url: string }[];
  ctas: { label: string; url: string; style?: string }[];
  seo: CmsSeo;
  /** Set only while the article's animation is switched on. */
  interactive?: CmsInteractive | null;
}

export interface CmsDetailResponse {
  item: CmsDetail;
  related: CmsCard[];
  popular: CmsCard[];
  sameSubtype: CmsCard[];
  sameType: CmsCard[];
  byAuthor: CmsCard[];
}

export interface CmsPageResponse {
  page: { key: string; title: string; path: string; description: string | null };
  route: { key: string; label: string; path: string; kind: "ROOT" | "TAB" | "TOPIC" };
  unknownRoute: boolean;
  query: string | null;
  /** `slots` (serial sections only): the slug at each serial, null where it is empty. */
  sections: Record<string, { key: string; name: string; items: CmsCard[]; total: number; slots?: (string | null)[] }>;
}

export interface CmsMenuNode {
  id: string;
  label: string;
  url: string | null;
  icon: string | null;
  openInNewTab: boolean;
  children: CmsMenuNode[];
}

export interface CmsCategoryNode {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  showInMenu: boolean;
  href: string;
  children: CmsCategoryNode[];
}

export interface CmsSite {
  settings: {
    site: { name: string; tagline: string; copyright: string; telegramUrl?: string; telegramLabel?: string; logo: CmsImage | null };
    contact: { email: string; phone?: string; address: string };
    seo: {
      defaultTitle: string;
      titleTemplate: string;
      defaultDescription: string;
      keywords: string[];
      siteUrl?: string;
      twitterHandle?: string;
      ogImage: CmsImage | null;
    };
  };
  menus: Record<string, CmsMenuNode[]>;
  categories: CmsCategoryNode[];
  pages: {
    key: string;
    title: string;
    path: string;
    description: string | null;
    isVisible: boolean;
    seo: CmsSeo;
    tabs: { key: string; label: string; path: string; kind: string; query: Record<string, string> | null }[];
  }[];
}
