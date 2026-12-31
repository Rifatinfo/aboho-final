import { ContentType, RouteKind, SectionSort, SectionSource } from "../../../generated/prisma/enums.js";
import { ARTICLE_FORMATS, ARTICLE_REGIONS, VIDEO_CATEGORIES } from "../content/content-types.js";

/**
 * The structure of the existing frontend (abaha-client), page by page: every
 * route it serves and every section it renders, with the content types each
 * section can show. Imported into the database by the seed; from then on it
 * is managed in the admin portal (/admin/pages, /admin/routes, /admin/sections).
 *
 * Section filter keys (also editable per section):
 *   subtype            only items with this subtype
 *   data               JSON equality on `data` fields; { "$exists": bool } checks presence
 *   authorSlug         only items by this author
 *   ignoreRouteFilter  fill from the whole page, not only the current tab
 *   allowDuplicates    may repeat items already shown higher on the page
 *   slots              each placement's position is a fixed serial (1 … maxItems): one item
 *                      per serial, and empty serials stay empty (the site fills them itself)
 *   noVideo            only stories without a video (checked when placing; not used for auto-fill)
 */

export interface SectionFilter {
  subtype?: string;
  data?: Record<string, unknown>;
  authorSlug?: string;
  excludeAuthorSlug?: string;
  ignoreRouteFilter?: boolean;
  allowDuplicates?: boolean;
  slots?: boolean;
  noVideo?: boolean;
}

export interface RouteFilter {
  subtype?: string;
  data?: Record<string, unknown>;
  categoryId?: string;
}

export interface RouteDef {
  key: string;
  label: string;
  query?: Record<string, string>;
  filter?: RouteFilter;
  kind?: RouteKind;
}

export interface SectionDef {
  key: string;
  name: string;
  description: string;
  layout: string;
  allowedTypes: ContentType[];
  maxItems: number | null;
  source?: SectionSource;
  sort?: SectionSort;
  routeKeys?: string[];
  filter?: SectionFilter;
}

export interface PageDef {
  key: string;
  title: string;
  path: string;
  description: string;
  /** Query parameter that selects a tab route on this page. */
  tabParam?: string;
  routes: RouteDef[];
  sections: SectionDef[];
}

const T = ContentType;

/** Types that render as a regular story card (headline + image + label). */
const STORY_TYPES: ContentType[] = [
  T.ARTICLE,
  T.OPINION,
  T.PHOTO_STORY,
  T.INVESTIGATION,
  T.ANALYSIS,
  T.MEDIA_WATCH,
  T.CASE_STUDY,
  T.INVESTIGATIVE_REPORT,
  T.FACT_CHECK,
  T.CHAPTER,
  T.BANNER,
];
const VIDEO_TYPES: ContentType[] = [T.VIDEO, T.VIDEO_OPINION];
const FACT_TYPES: ContentType[] = [
  T.FACT_CHECK,
  T.INVESTIGATION,
  T.MEDIA_WATCH,
  T.ANALYSIS,
  T.CASE_STUDY,
  T.INVESTIGATIVE_REPORT,
  T.VIDEO,
];

const videoTabKeys = VIDEO_CATEGORIES.map((c) => c.value);

/** The home hero: a full-width slider that moves to the next story on its own. */
export const HERO_SLIDES = 5;
export const HERO_NAME = "Hero — lead stories (slider)";
export const HERO_DESCRIPTION =
  "Full-width lead stories at the very top of the site, over a large photo. They change on their own every few seconds; pinned stories come first, then the newest fill the rest.";
export const HERO_LAYOUT = "Full-bleed image · label · large headline · deck · rotates automatically";

/** The home সম্পাদকীয় lead: an opinion piece chosen in the CMS (data fix 2026-12-editorial-lead-pick). */
export const EDITORIAL_LEAD_NAME = "সম্পাদকীয় — lead";
export const EDITORIAL_LEAD_DESCRIPTION =
  "The editorial shown large at the top of সম্পাদকীয় on the home page, with “আজকের সম্পাদকীয়” and “পুরোটা পড়ুন”. Pin an opinion piece to choose it; with nothing pinned, the house editorial from the সম্পাদকীয় page shows.";
export const EDITORIAL_LEAD_LAYOUT = "Photo + headline + excerpt + byline";

/** The list beside the home সর্বশেষ lead: articles at fixed serials 1–5 (data fix 2026-12-latest-list). */
export const LATEST_LEAD_DESCRIPTION =
  "The big story on the left of সর্বশেষ, under the hero. Pin an article to choose it; with nothing pinned, the newest article shows.";
export const LATEST_LIST_KEY = "latest-list";
export const LATEST_LIST_SLOTS = 5;
export const LATEST_LIST_NAME = "সর্বশেষ — list (serial ১–৫)";
export const LATEST_LIST_DESCRIPTION =
  "The five stories beside the সর্বশেষ lead. Give any text story (news, opinion, editorial, feature, analysis, …) a serial (position 1–5) to fix its place in the list; stories with a video can't be placed here. One story per serial, so a new one takes the serial over. Serials left empty show the newest articles.";
/** Text stories that can take a সর্বশেষ serial: everything with its own page except video and photo formats. */
export const LATEST_LIST_TYPES: ContentType[] = [
  ContentType.ARTICLE,
  ContentType.OPINION,
  ContentType.ANALYSIS,
  ContentType.FACT_CHECK,
  ContentType.INVESTIGATION,
  ContentType.INVESTIGATIVE_REPORT,
  ContentType.MEDIA_WATCH,
  ContentType.CASE_STUDY,
  ContentType.CHAPTER,
];
export const LATEST_LIST_FILTER: SectionFilter = { slots: true, noVideo: true };
export const LATEST_LIST_LAYOUT = "Numbered list · headline + thumbnail";

export const SITE_STRUCTURE: PageDef[] = [
  {
    key: "home",
    title: "প্রচ্ছদ",
    path: "/",
    description: "The home page.",
    routes: [{ key: "root", label: "প্রচ্ছদ" }],
    sections: [
      {
        key: "hero",
        name: HERO_NAME,
        description: HERO_DESCRIPTION,
        layout: HERO_LAYOUT,
        allowedTypes: STORY_TYPES,
        maxItems: HERO_SLIDES,
      },
      {
        key: "latest-lead",
        name: "সর্বশেষ — lead",
        description: LATEST_LEAD_DESCRIPTION,
        layout: "Tall photo card with overlay headline",
        allowedTypes: [T.ARTICLE],
        maxItems: 1,
        // Pinned only: filling itself here would take the newest article away from the sections below.
        source: SectionSource.MANUAL,
      },
      {
        key: LATEST_LIST_KEY,
        name: LATEST_LIST_NAME,
        description: LATEST_LIST_DESCRIPTION,
        layout: LATEST_LIST_LAYOUT,
        allowedTypes: LATEST_LIST_TYPES,
        maxItems: LATEST_LIST_SLOTS,
        // Serials only; the site fills the empty ones with the newest articles itself.
        source: SectionSource.MANUAL,
        filter: LATEST_LIST_FILTER,
      },
      {
        key: "news-lead",
        name: "তথ্য — lead",
        description: "Large lead story of the home তথ্য block.",
        layout: "Wide image card with overlay headline",
        allowedTypes: [T.ARTICLE],
        maxItems: 1,
      },
      {
        key: "news-special",
        name: "তথ্য — বিশেষ",
        description: "The বিশেষ list beside the lead.",
        layout: "4-row list · headline + small image",
        allowedTypes: [T.ARTICLE],
        maxItems: 4,
      },
      {
        key: "news-grid",
        name: "তথ্য — grid",
        description: "Four cards under the তথ্য lead.",
        layout: "4-column card grid",
        allowedTypes: [T.ARTICLE],
        maxItems: 4,
      },
      {
        key: "video-lead",
        name: "ভিডিও — lead",
        description: "The large video of the home ভিডিও block (opens the player).",
        layout: "16:9 player poster",
        allowedTypes: VIDEO_TYPES,
        maxItems: 1,
      },
      {
        key: "video-below",
        name: "ভিডিও — below lead",
        description: "Two videos under the lead.",
        layout: "2 video cards",
        allowedTypes: VIDEO_TYPES,
        maxItems: 2,
      },
      {
        key: "video-side",
        name: "ভিডিও — side grid",
        description: "The 2×3 grid of videos to the right.",
        layout: "2×3 small video cards",
        allowedTypes: VIDEO_TYPES,
        maxItems: 6,
      },
      {
        key: "photos",
        name: "ছবি",
        description: "The home ছবি block on the brand background.",
        layout: "3-column photo cards (4:3)",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 6,
      },
      {
        key: "editorial-lead",
        name: EDITORIAL_LEAD_NAME,
        description: EDITORIAL_LEAD_DESCRIPTION,
        layout: EDITORIAL_LEAD_LAYOUT,
        allowedTypes: [T.OPINION],
        maxItems: 1,
        // Pinned only; with nothing pinned the site shows the house editorial from the সম্পাদকীয় page.
        source: SectionSource.MANUAL,
      },
      {
        key: "editorial-list",
        name: "সম্পাদকীয় — episodes",
        description: "Four episodes under the সম্পাদকীয় lead.",
        layout: "4 small video cards",
        allowedTypes: [T.VIDEO_OPINION, T.VIDEO, T.OPINION],
        maxItems: 4,
      },
      {
        key: "fact-carousel",
        name: "ফ্যাক্ট বিশ্লেষণ carousel",
        description: "The scrolling ফ্যাক্ট বিশ্লেষণ strip at the bottom of the home page.",
        layout: "Horizontal carousel · 3 visible",
        allowedTypes: FACT_TYPES,
        maxItems: 10,
      },
    ],
  },
  {
    key: "news",
    title: "তথ্য",
    path: "/news",
    description: "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও তথ্য — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।",
    tabParam: "tab",
    routes: [
      { key: "root", label: "সব তথ্য" },
      ...ARTICLE_FORMATS.map((f) => ({ key: f.value, label: f.label, query: { tab: f.value }, filter: { subtype: f.value } })),
      ...ARTICLE_REGIONS.map((r) => ({ key: r.value, label: r.label, query: { tab: r.value }, filter: { data: { region: r.value } } })),
      // One TOPIC route per category is generated from the categories.
    ],
    sections: [
      {
        key: "lead",
        name: "Lead story",
        description: "The large lead story at the top of the list.",
        layout: "Large image + headline + deck",
        allowedTypes: [T.ARTICLE],
        maxItems: 1,
      },
      {
        key: "side",
        name: "Side stories",
        description: "The three stories beside the lead.",
        layout: "3-row list with thumbnails",
        allowedTypes: [T.ARTICLE],
        maxItems: 3,
      },
      {
        key: "grid",
        name: "আরও তথ্য grid",
        description: "Card grid under the lead.",
        layout: "4-column grid · up to 8",
        allowedTypes: [T.ARTICLE],
        maxItems: 8,
      },
      {
        key: "latest",
        name: "সর্বশেষ",
        description: "Everything else, newest first (loads more as you scroll).",
        layout: "Long list",
        allowedTypes: [T.ARTICLE],
        maxItems: 60,
      },
      {
        key: "most-read",
        name: "সর্বাধিক পঠিত",
        description: "Sidebar of the most-read articles (by views).",
        layout: "Numbered sidebar list",
        allowedTypes: [T.ARTICLE],
        maxItems: 5,
        source: SectionSource.AUTO,
        sort: SectionSort.POPULAR,
        filter: { ignoreRouteFilter: true, allowDuplicates: true },
      },
    ],
  },
  {
    key: "video",
    title: "ভিডিও",
    path: "/video",
    description: "গল্প বলার নতুন ভাষা — ভিডিও ফিচার, এক্সপ্লেইনার, মাইক্রো ডকু, কথন আর সাক্ষাৎকার, এক জায়গায়।",
    tabParam: "cat",
    routes: [
      { key: "root", label: "সব ভিডিও" },
      ...VIDEO_CATEGORIES.map((c) => ({ key: c.value, label: c.label, query: { cat: c.value }, filter: { subtype: c.value } })),
    ],
    sections: [
      {
        key: "featured",
        name: "Featured video",
        description: "The big video in the header block.",
        layout: "Large 16:9 player poster",
        allowedTypes: [T.VIDEO],
        maxItems: 1,
      },
      {
        key: "hero-side",
        name: "Header side videos",
        description: "The three videos beside the featured one.",
        layout: "3-row list",
        allowedTypes: [T.VIDEO],
        maxItems: 3,
      },
      {
        key: "trending",
        name: "এখন আলোচনায়",
        description: "Trending videos (videos marked “trending” fill it automatically).",
        layout: "4-column grid on brand background",
        allowedTypes: [T.VIDEO],
        maxItems: 8,
        routeKeys: ["root"],
        filter: { data: { trending: true } },
      },
      ...VIDEO_CATEGORIES.map(
        (c): SectionDef => ({
          key: `shelf-${c.value}`,
          name: `${c.label} shelf`,
          description: `The ${c.label} row on the main video page.`,
          layout: "Category shelf · lead + list",
          allowedTypes: [T.VIDEO],
          maxItems: 12,
          routeKeys: ["root"],
          filter: { subtype: c.value, allowDuplicates: true },
        }),
      ),
      {
        key: "popular",
        name: "সবচেয়ে বেশি দেখা",
        description: "Most-watched videos (by views).",
        layout: "Ranked list",
        allowedTypes: [T.VIDEO],
        maxItems: 5,
        routeKeys: ["root"],
        source: SectionSource.AUTO,
        sort: SectionSort.POPULAR,
        filter: { allowDuplicates: true },
      },
      {
        key: "fresh",
        name: "নতুন প্রকাশিত",
        description: "Newest uploads (videos not marked trending).",
        layout: "4-column grid",
        allowedTypes: [T.VIDEO],
        maxItems: 8,
        routeKeys: ["root"],
        filter: { allowDuplicates: true, data: { trending: { $exists: false } } },
      },
      {
        key: "category-all",
        name: "All videos of the category",
        description: "The full list on a category page (/video?cat=…).",
        layout: "Grid with descriptions",
        allowedTypes: [T.VIDEO],
        maxItems: 60,
        routeKeys: videoTabKeys,
        filter: { allowDuplicates: true },
      },
    ],
  },
  {
    key: "photo",
    title: "ছবি",
    path: "/photo",
    description: "ছবিতে দেখা গল্প — ফটোস্টোরি, দিনের সেরা ছবি, ফটোকার্ড আর আলোকচিত্র নিয়ে মন্তব্য।",
    tabParam: "tab",
    routes: [
      { key: "root", label: "সব" },
      { key: "photo", label: "আলোকচিত্র", query: { tab: "photo" } },
      { key: "card", label: "ফটোকার্ড", query: { tab: "card" } },
      { key: "comment", label: "মন্তব্য", query: { tab: "comment" } },
    ],
    sections: [
      {
        key: "hero",
        name: "Photo hero",
        description: "Full-width lead photo story at the top of /photo.",
        layout: "Full-bleed photo with title",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 1,
        filter: { data: { archiveYear: { $exists: false } } },
      },
      {
        key: "photo-of-day",
        name: "আজকের সেরা ছবি",
        description: "Photo of the day (manual: only what you place here).",
        layout: "Large photo + caption block",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 1,
        source: SectionSource.MANUAL,
        routeKeys: ["root", "photo"],
      },
      {
        key: "weekly-best",
        name: "সপ্তাহের সেরা আলোকচিত্র",
        description: "Editor's pick of the week (manual).",
        layout: "Horizontal strip of tall photos",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 12,
        source: SectionSource.MANUAL,
        routeKeys: ["root", "photo"],
      },
      {
        key: "special-story",
        name: "বিশেষ ফটোস্টোরি",
        description: "One long photo story with a photo mosaic (manual).",
        layout: "Mosaic + text",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 1,
        source: SectionSource.MANUAL,
        routeKeys: ["root", "photo"],
      },
      {
        key: "stories",
        name: "ছবিতে দেখা গল্প",
        description: "The paginated grid of photo stories (6 per page).",
        layout: "3-column grid, paginated",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 60,
        routeKeys: ["root", "photo"],
        filter: { data: { archiveYear: { $exists: false } } },
      },
      {
        key: "archive",
        name: "ফটো আর্কাইভ",
        description: "Historic photos (photo stories with an archive year).",
        layout: "6 black-and-white squares",
        allowedTypes: [T.PHOTO_STORY],
        maxItems: 6,
        routeKeys: ["root", "photo"],
        filter: { data: { archiveYear: { $exists: true } } },
      },
      {
        key: "cards",
        name: "ফটোকার্ড",
        description: "Fact cards.",
        layout: "3-column card grid",
        allowedTypes: [T.PHOTO_CARD],
        maxItems: 30,
        routeKeys: ["root", "card"],
      },
      {
        key: "comments",
        name: "মন্তব্য",
        description: "Comment pieces about photography.",
        layout: "Article list",
        allowedTypes: [T.PHOTO_COMMENT],
        maxItems: 30,
        routeKeys: ["root", "comment"],
      },
    ],
  },
  {
    key: "opinion",
    title: "সম্পাদকীয়",
    path: "/opinion",
    description: "যুক্তি, ভিন্নমত আর দায়িত্বশীল আলোচনার জায়গা — আবহের সম্পাদকীয়, মতামত, কলাম ও ভিডিও মতামত।",
    tabParam: "tab",
    routes: [
      { key: "root", label: "সব" },
      { key: "opinion", label: "মতামত", query: { tab: "opinion" } },
      { key: "video", label: "ভিডিও মতামত", query: { tab: "video" } },
    ],
    sections: [
      {
        key: "hero",
        name: "Opinion hero",
        description: "The lead opinion on the paper-colored header.",
        layout: "Large headline + byline + image",
        allowedTypes: [T.OPINION],
        maxItems: 1,
        routeKeys: ["root", "opinion"],
        filter: { excludeAuthorSlug: "a-editor" },
      },
      {
        key: "special",
        name: "বিশেষ মতামত",
        description: "Lead opinion with overlay text plus supporting list (manual).",
        layout: "Overlay lead + list",
        allowedTypes: [T.OPINION],
        maxItems: 4,
        source: SectionSource.MANUAL,
        routeKeys: ["root", "opinion"],
      },
      {
        key: "popular",
        name: "আলোচিত মতামত",
        description: "Most-read opinions this week.",
        layout: "Quote grid with images",
        allowedTypes: [T.OPINION],
        maxItems: 4,
        sort: SectionSort.POPULAR,
        routeKeys: ["root", "opinion"],
        filter: { excludeAuthorSlug: "a-editor" },
      },
      {
        key: "editorial",
        name: "সম্পাদকীয় নিবন্ধ",
        description: "The house editorial (opinions by the editorial board).",
        layout: "Centered long-form text",
        allowedTypes: [T.OPINION],
        maxItems: 1,
        routeKeys: ["root", "opinion"],
        filter: { authorSlug: "a-editor", allowDuplicates: true },
      },
      {
        key: "recent",
        name: "সাম্প্রতিক মতামত",
        description: "Recent opinions list.",
        layout: "List with bylines",
        allowedTypes: [T.OPINION],
        maxItems: 20,
        routeKeys: ["root", "opinion"],
        filter: { excludeAuthorSlug: "a-editor" },
      },
      {
        key: "video-opinions",
        name: "ভিডিও মতামত",
        description: "Video opinions.",
        layout: "Video card grid",
        allowedTypes: [T.VIDEO_OPINION],
        maxItems: 30,
        routeKeys: ["root", "video"],
      },
    ],
  },
  {
    key: "fact-check",
    title: "ফ্যাক্ট বিশ্লেষণ",
    path: "/fact-check",
    description: "দাবি যাচাই, প্রমাণ উপস্থাপন, সূত্র উন্মুক্ত — আবহের ফ্যাক্ট চেক, মিডিয়া ওয়াচ, বিশ্লেষণ ও কেইস স্টাডি।",
    tabParam: "tab",
    routes: [
      { key: "root", label: "সব" },
      { key: "factcheck", label: "ফ্যাক্ট চেক", query: { tab: "factcheck" } },
      { key: "media", label: "মিডিয়া ওয়াচ", query: { tab: "media" } },
      { key: "analysis", label: "বিশ্লেষণ", query: { tab: "analysis" } },
      { key: "cases", label: "কেইস স্টাডিস", query: { tab: "cases" } },
    ],
    sections: [
      {
        key: "investigation",
        name: "বিশেষ অনুসন্ধান (hero)",
        description: "The lead investigation at the top of /fact-check.",
        layout: "Image + headline + key numbers",
        allowedTypes: [T.INVESTIGATION],
        maxItems: 1,
        routeKeys: ["root"],
      },
      {
        key: "fact-checks",
        name: "সর্বশেষ ফ্যাক্ট চেক",
        description: "Latest fact checks; the first is shown large.",
        layout: "Featured card + 2-column grid",
        allowedTypes: [T.FACT_CHECK],
        maxItems: 30,
        routeKeys: ["root", "factcheck"],
      },
      {
        key: "media-reports",
        name: "মিডিয়া ওয়াচ reports",
        description: "Media watch report cards.",
        layout: "3-column teaser grid",
        allowedTypes: [T.MEDIA_WATCH],
        maxItems: 12,
        routeKeys: ["root", "media"],
      },
      {
        key: "analysis",
        name: "আলোচিত বিশ্লেষণ",
        description: "The featured analysis with its expert quote.",
        layout: "Text + chart",
        allowedTypes: [T.ANALYSIS],
        maxItems: 1,
        routeKeys: ["root", "analysis"],
      },
      {
        key: "case-studies",
        name: "কেইস স্টাডিস",
        description: "Case studies.",
        layout: "Stacked case cards",
        allowedTypes: [T.CASE_STUDY],
        maxItems: 12,
        routeKeys: ["root", "cases"],
      },
      {
        key: "investigative-reports",
        name: "অনুসন্ধানী প্রতিবেদন",
        description: "Investigative reports.",
        layout: "Boxed teaser grid",
        allowedTypes: [T.INVESTIGATIVE_REPORT],
        maxItems: 12,
        routeKeys: ["root", "cases"],
      },
    ],
  },
  {
    key: "special",
    title: "বিশেষ চ্যাপ্টার",
    path: "/special",
    description: "জাতীয় ও আন্তর্জাতিক দিবস, উৎসব, ক্যাম্পেইন আর ঐতিহাসিক আয়োজন — আবহের বিশেষ চ্যাপ্টার।",
    routes: [{ key: "root", label: "বিশেষ চ্যাপ্টার" }],
    sections: [
      {
        key: "hero",
        name: "Chapter hero",
        description: "The featured chapter at the top of /special.",
        layout: "Full-width themed hero",
        allowedTypes: [T.CHAPTER],
        maxItems: 1,
      },
      {
        key: "popular",
        name: "আলোচিত আয়োজন",
        description: "Mosaic of reader favourites: 1 large, 2 medium, 4 small.",
        layout: "Mosaic (7)",
        allowedTypes: [T.CHAPTER],
        maxItems: 7,
        filter: { allowDuplicates: true, data: { popular: true } },
      },
      {
        key: "all-chapters",
        name: "All chapters (timeline lists)",
        description: "Every published chapter. Feeds চলমান, আসন্ন, collections and the archive by date automatically.",
        layout: "Automatic by date",
        allowedTypes: [T.CHAPTER],
        maxItems: 200,
        source: SectionSource.AUTO,
        filter: { allowDuplicates: true },
      },
    ],
  },
];
