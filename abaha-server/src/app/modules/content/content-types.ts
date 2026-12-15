import { z } from "zod";
import { ContentType } from "../../../generated/prisma/enums.js";
import { ALLOWED_AUDIO_TYPES, AUDIO_PATH_RE, type AllowedAudioMime } from "../../constants/upload.constants.js";

/**
 * The content-type registry: every kind of content the frontend renders, with
 * the fields its components actually read. It drives three things:
 *  - API validation of each item's type-specific `data`,
 *  - the admin editor (each type gets its own form; served at /cms/content-types),
 *  - which sections a type may be placed in (PageSection.allowedTypes).
 */

export type FieldKind =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "date"
  | "color"
  | "url"
  | "image"
  | "audio"
  | "stringList"
  | "objectList";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: FieldOption[];
  /** For a select whose options depend on another field's value. */
  dependsOn?: string;
  optionsByParent?: Record<string, FieldOption[]>;
  /** For objectList: the fields of each row. */
  itemFields?: FieldDef[];
  max?: number;
  defaultValue?: string | number | boolean;
}

type Mode = "required" | "optional" | "none";

export interface CoreFieldsConfig {
  titleLabel: string;
  subtitle: { label: string; help?: string } | null;
  excerpt: { label: string; required: boolean; help?: string } | null;
  description: { label: string; required: boolean; help?: string } | null;
  body: { label: string; required: boolean } | null;
  /** profile = pick an Author; text = free-text byline; either = both offered. */
  author: "profile" | "profile-required" | "text" | "either" | "none";
  category: "required" | "optional";
  featuredImage: Mode;
  featuredImageLabel: string;
  thumbnail: boolean;
  gallery: { label: string; help?: string } | null;
  video: Mode;
  readMinutes: boolean;
  views: boolean;
  links: boolean;
  ctas: boolean;
}

export interface ContentTypeDef {
  type: ContentType;
  label: string;
  labelBn: string;
  description: string;
  /** lucide icon name used by the admin. */
  icon: string;
  /** Frontend detail URL; null when the type has no page of its own. */
  detailPath: string | null;
  /** The frontend section family this type belongs to. */
  group: "news" | "video" | "photo" | "opinion" | "fact-check" | "special" | "general";
  subtype: { label: string; required: boolean; options: FieldOption[] } | null;
  core: CoreFieldsConfig;
  fields: FieldDef[];
}

// ─── Option lists (mirroring the frontend's tabs and labels) ─────────────────

/** Narration / podcast audio played on the item's page ("listen to this article"). */
const AUDIO: FieldDef = {
  key: "audio",
  label: "Audio",
  kind: "audio",
  help: "Optional narration or podcast for this item. Readers can listen to it on the page.",
};

export const ARTICLE_FORMATS: FieldOption[] = [
  { value: "report", label: "প্রতিবেদন" },
  { value: "feature", label: "ফিচার" },
  { value: "video", label: "ভিডিও সংবাদ" },
  { value: "essay", label: "প্রবন্ধ" },
];

export const ARTICLE_REGIONS: FieldOption[] = [
  { value: "national", label: "জাতীয়" },
  { value: "country", label: "সারাদেশ" },
  { value: "international", label: "আন্তর্জাতিক" },
];

export const VIDEO_CATEGORIES: FieldOption[] = [
  { value: "feature", label: "ভিডিও ফিচার" },
  { value: "filler", label: "ফিলার" },
  { value: "kothon", label: "কথন" },
  { value: "explainer", label: "এক্সপ্লেইনার" },
  { value: "microdoc", label: "মাইক্রো ডকু" },
  { value: "story", label: "ভিডিও স্টোরি" },
  { value: "interview", label: "সাক্ষাৎকার" },
];

export const PHOTO_CARD_KINDS: FieldOption[] = [
  { value: "stat", label: "পরিসংখ্যান (Stat)" },
  { value: "quote", label: "উক্তি (Quote)" },
  { value: "photo", label: "ছবি (Photo)" },
  { value: "compare", label: "তুলনা (Compare)" },
];

export const VERDICTS: FieldOption[] = [
  { value: "true", label: "সত্য" },
  { value: "false", label: "মিথ্যা" },
  { value: "misleading", label: "বিভ্রান্তিকর" },
  { value: "partial", label: "আংশিক সত্য" },
  { value: "unverified", label: "যাচাই করা যায়নি" },
];

export const CHAPTER_COLLECTIONS: { value: string; label: string; subs: string[] }[] = [
  { value: "national", label: "জাতীয় দিবস", subs: ["স্বাধীনতা দিবস", "বিজয় দিবস", "ভাষা দিবস", "জাতীয় ইতিহাস ও ঐতিহ্য"] },
  {
    value: "international",
    label: "আন্তর্জাতিক দিবস",
    subs: ["আন্তর্জাতিক নারী দিবস", "বিশ্ব পরিবেশ দিবস", "বিশ্ব মানবাধিকার দিবস", "আন্তর্জাতিক মাতৃভাষা দিবস"],
  },
  { value: "festival", label: "উৎসব ও উদযাপন", subs: ["বাংলা নববর্ষ", "ঈদ আয়োজন", "দুর্গাপূজা", "সাংস্কৃতিক উৎসব"] },
  {
    value: "campaign",
    label: "বিশেষ ক্যাম্পেইন",
    subs: ["সামাজিক সচেতনতা", "পরিবেশ ও জলবায়ু", "জনস্বাস্থ্য সচেতনতা", "শিক্ষা ও তরুণ প্রজন্ম", "মানবিক উদ্যোগ"],
  },
  {
    value: "history",
    label: "ঐতিহাসিক ও বিশেষ আয়োজন",
    subs: ["ঐতিহাসিক ঘটনা", "গুরুত্বপূর্ণ ব্যক্তিত্ব", "ঐতিহ্য ও সংস্কৃতি", "বিশেষ স্মরণ", "সমসাময়িক গুরুত্বপূর্ণ বিষয়"],
  },
];

// ─── Shared building blocks ──────────────────────────────────────────────────

/** Every type can override the small label shown above its headline on cards. */
const KICKER: FieldDef = {
  key: "kicker",
  label: "Display label (kicker)",
  kind: "text",
  max: 80,
  help: "Small label above the headline on cards, e.g. “বিশ্লেষণ”. Leave empty to use the category / format.",
};

const core = (overrides: Partial<CoreFieldsConfig>): CoreFieldsConfig => ({
  titleLabel: "Title",
  subtitle: null,
  excerpt: { label: "Short description", required: false },
  description: null,
  body: null,
  author: "none",
  category: "optional",
  featuredImage: "optional",
  featuredImageLabel: "Featured image",
  thumbnail: true,
  gallery: null,
  video: "none",
  readMinutes: false,
  views: false,
  links: false,
  ctas: false,
  ...overrides,
});

const stringList = (key: string, label: string, help?: string, required = false): FieldDef => ({
  key,
  label,
  kind: "stringList",
  help,
  required,
});

// ─── The registry ────────────────────────────────────────────────────────────

export const CONTENT_TYPES: ContentTypeDef[] = [
  {
    type: ContentType.ARTICLE,
    label: "Article",
    labelBn: "খবর",
    description: "News report, feature or video news shown on the home page and /news.",
    icon: "Newspaper",
    detailPath: "/news/:slug",
    group: "news",
    subtype: { label: "Format (ফরম্যাট)", required: true, options: ARTICLE_FORMATS },
    core: core({
      excerpt: { label: "Deck / summary", required: true, help: "Shown under the headline and on cards." },
      body: { label: "Article body", required: true },
      author: "either",
      category: "required",
      featuredImage: "required",
      readMinutes: true,
      views: true,
      links: true,
      ctas: true,
      gallery: { label: "Additional images" },
    }),
    fields: [
      { key: "region", label: "Region (অঞ্চল)", kind: "select", required: true, options: ARTICLE_REGIONS },
      { key: "quote", label: "Pull quote", kind: "textarea", help: "Highlighted quote shown inside the article." },
      KICKER,
      AUDIO,
    ],
  },
  {
    type: ContentType.VIDEO,
    label: "Video",
    labelBn: "ভিডিও",
    description: "A video in one of the /video categories (feature, explainer, micro doc, …).",
    icon: "Clapperboard",
    detailPath: "/video/:slug",
    group: "video",
    subtype: { label: "Video category", required: true, options: VIDEO_CATEGORIES },
    core: core({
      excerpt: null,
      description: { label: "Video description", required: true },
      featuredImage: "required",
      featuredImageLabel: "Poster / thumbnail image",
      video: "required",
      views: true,
      links: true,
    }),
    fields: [
      { key: "duration", label: "Duration", kind: "text", required: true, placeholder: "১২:৪৫", help: "mm:ss, or “লাইভ” for a live stream." },
      {
        key: "badge",
        label: "Badge",
        kind: "select",
        options: [
          { value: "ফিচার্ড", label: "ফিচার্ড (Featured)" },
          { value: "লাইভ", label: "লাইভ (Live)" },
        ],
      },
      { key: "trending", label: "Trending (এখন আলোচনায়)", kind: "boolean" },
      KICKER,
    ],
  },
  {
    type: ContentType.PHOTO_STORY,
    label: "Photo story",
    labelBn: "ফটোস্টোরি",
    description: "A photo essay with a gallery of captioned frames. Also used for the photo archive.",
    icon: "Images",
    detailPath: "/photo/:slug",
    group: "photo",
    subtype: null,
    core: core({
      excerpt: { label: "Description", required: true },
      featuredImage: "required",
      featuredImageLabel: "Lead photo",
      gallery: { label: "Story frames", help: "Each frame is shown in order with its own caption." },
    }),
    fields: [
      { key: "photographer", label: "Photographer", kind: "text", required: true },
      { key: "location", label: "Location", kind: "text", required: true },
      { key: "count", label: "Number of photos", kind: "number", help: "Leave empty to use the gallery size." },
      { key: "tall", label: "Tall tile in the story grid", kind: "boolean" },
      { key: "archiveYear", label: "Archive year", kind: "text", help: "Set for ফটো আর্কাইভ items, e.g. “১৯৭০”." },
      KICKER,
    ],
  },
  {
    type: ContentType.PHOTO_CARD,
    label: "Photo card",
    labelBn: "ফটোকার্ড",
    description: "A shareable fact card: a statistic, a quote, a photo with a headline, or a comparison.",
    icon: "SquareStack",
    detailPath: "/photo/:slug",
    group: "photo",
    subtype: { label: "Card kind", required: true, options: PHOTO_CARD_KINDS },
    core: core({
      titleLabel: "Headline",
      excerpt: null,
      description: { label: "Context (shown on the card page)", required: true },
      featuredImage: "optional",
      featuredImageLabel: "Card image (photo cards)",
      thumbnail: false,
    }),
    fields: [
      { key: "topic", label: "Topic label", kind: "text", required: true, placeholder: "জলবায়ু" },
      { key: "stat", label: "Statistic", kind: "text", placeholder: "২৬%", help: "Stat cards." },
      { key: "statLabel", label: "Statistic label", kind: "text", help: "Stat cards." },
      { key: "quoteBy", label: "Quote by", kind: "text", help: "Quote cards." },
      {
        key: "compare",
        label: "Comparison rows",
        kind: "objectList",
        help: "Compare cards.",
        itemFields: [
          { key: "label", label: "Label", kind: "text", required: true },
          { key: "value", label: "Value", kind: "text", required: true },
        ],
      },
      { key: "source", label: "Source", kind: "text", required: true },
    ],
  },
  {
    type: ContentType.PHOTO_COMMENT,
    label: "Photo comment",
    labelBn: "ছবি · মন্তব্য",
    description: "A comment piece about photography, shown under ছবি › মন্তব্য.",
    icon: "MessageSquareQuote",
    detailPath: "/photo/:slug",
    group: "photo",
    subtype: null,
    core: core({
      excerpt: { label: "Summary", required: true },
      body: { label: "Comment body", required: true },
      author: "either",
      featuredImage: "required",
      readMinutes: true,
    }),
    fields: [
      { key: "role", label: "Writer's role", kind: "text", help: "Used with a free-text byline." },
      { key: "avatar", label: "Writer's photo", kind: "image", help: "Used with a free-text byline." },
      KICKER,
    ],
  },
  {
    type: ContentType.OPINION,
    label: "Opinion",
    labelBn: "মতামত",
    description: "Opinion, column or the house editorial (choose the editorial-board author for editorials).",
    icon: "PenLine",
    detailPath: "/opinion/:slug",
    group: "opinion",
    subtype: null,
    core: core({
      excerpt: { label: "Excerpt", required: true },
      body: { label: "Opinion body", required: true },
      author: "profile-required",
      featuredImage: "optional",
      readMinutes: true,
      views: true,
    }),
    fields: [
      { key: "quote", label: "Pull quote", kind: "textarea", help: "Shown after the second paragraph." },
      KICKER,
      AUDIO,
    ],
  },
  {
    type: ContentType.VIDEO_OPINION,
    label: "Video opinion",
    labelBn: "ভিডিও মতামত",
    description: "An expert or columnist on camera, shown under সম্পাদকীয় › ভিডিও মতামত.",
    icon: "Video",
    detailPath: "/opinion/video/:slug",
    group: "opinion",
    subtype: null,
    core: core({
      excerpt: null,
      description: { label: "Description", required: true },
      featuredImage: "required",
      featuredImageLabel: "Poster image",
      video: "optional",
      views: true,
    }),
    fields: [
      { key: "speaker", label: "Speaker", kind: "text", required: true },
      { key: "role", label: "Speaker's role", kind: "text", required: true },
      { key: "duration", label: "Duration", kind: "text", required: true, placeholder: "১২:৩০" },
      KICKER,
    ],
  },
  {
    type: ContentType.FACT_CHECK,
    label: "Fact check",
    labelBn: "ফ্যাক্ট চেক",
    description: "A verified claim with a verdict, evidence and sources.",
    icon: "BadgeCheck",
    detailPath: "/fact-check/:slug",
    group: "fact-check",
    subtype: null,
    core: core({
      titleLabel: "Verdict headline",
      excerpt: null,
      featuredImage: "required",
      featuredImageLabel: "Claim image",
    }),
    fields: [
      { key: "claim", label: "The claim", kind: "textarea", required: true },
      { key: "circulatedOn", label: "Where it circulated", kind: "text", required: true, placeholder: "ফেসবুক · ১২ হাজার শেয়ার" },
      { key: "verdict", label: "Verdict", kind: "select", required: true, options: VERDICTS },
      { key: "evidence", label: "Evidence (যা পেয়েছি)", kind: "textarea", required: true },
      stringList("sources", "Verification sources", "One source per row.", true),
    ],
  },
  {
    type: ContentType.INVESTIGATION,
    label: "Special investigation",
    labelBn: "বিশেষ অনুসন্ধান",
    description: "The lead investigation shown at the top of /fact-check.",
    icon: "Search",
    detailPath: "/fact-check/:slug",
    group: "fact-check",
    subtype: null,
    core: core({
      excerpt: { label: "Summary", required: true },
      body: { label: "Investigation body", required: true },
      featuredImage: "required",
    }),
    fields: [
      { key: "label", label: "Label", kind: "text", defaultValue: "বিশেষ অনুসন্ধান" },
      { key: "researcher", label: "Research team", kind: "text", required: true },
      { key: "lead", label: "Led by", kind: "text", required: true },
      stringList("method", "Method steps", "How the investigation was done, one step per row."),
      {
        key: "stats",
        label: "Key numbers",
        kind: "objectList",
        itemFields: [
          { key: "value", label: "Value", kind: "text", required: true },
          { key: "label", label: "Label", kind: "text", required: true },
        ],
      },
    ],
  },
  {
    type: ContentType.MEDIA_WATCH,
    label: "Media watch report",
    labelBn: "মিডিয়া ওয়াচ",
    description: "A media accountability report.",
    icon: "Tv",
    detailPath: "/fact-check/:slug",
    group: "fact-check",
    subtype: null,
    core: core({
      excerpt: { label: "Summary", required: true },
      body: { label: "Report body", required: true },
      featuredImage: "required",
    }),
    fields: [{ key: "finding", label: "Key finding (মূল পর্যবেক্ষণ)", kind: "textarea", required: true }],
  },
  {
    type: ContentType.ANALYSIS,
    label: "Analysis",
    labelBn: "বিশ্লেষণ",
    description: "A data analysis piece with an expert quote.",
    icon: "ChartLine",
    detailPath: "/fact-check/:slug",
    group: "fact-check",
    subtype: null,
    core: core({
      excerpt: { label: "Summary", required: true },
      body: { label: "Analysis body", required: true },
      featuredImage: "required",
    }),
    fields: [
      { key: "expertName", label: "Expert name", kind: "text", required: true },
      { key: "expertRole", label: "Expert role", kind: "text", required: true },
      { key: "expertQuote", label: "Expert quote", kind: "textarea", required: true },
    ],
  },
  {
    type: ContentType.CASE_STUDY,
    label: "Case study",
    labelBn: "কেইস স্টাডি",
    description: "A full case study: question, method, findings and conclusion.",
    icon: "FolderSearch",
    detailPath: "/fact-check/:slug",
    group: "fact-check",
    subtype: null,
    core: core({ excerpt: null, featuredImage: "required", featuredImageLabel: "Cover image" }),
    fields: [
      { key: "context", label: "Context", kind: "textarea", required: true },
      { key: "question", label: "Question", kind: "textarea", required: true },
      { key: "method", label: "Method", kind: "textarea", required: true },
      stringList("findings", "Findings", "One finding per row.", true),
      stringList("references", "References", "One reference per row."),
      { key: "conclusion", label: "Conclusion", kind: "textarea", required: true },
    ],
  },
  {
    type: ContentType.INVESTIGATIVE_REPORT,
    label: "Investigative report",
    labelBn: "অনুসন্ধানী প্রতিবেদন",
    description: "A long-form investigative report with key findings.",
    icon: "FileSearch",
    detailPath: "/fact-check/:slug",
    group: "fact-check",
    subtype: null,
    core: core({
      excerpt: { label: "Summary", required: true },
      body: { label: "Report body", required: true },
      featuredImage: "required",
    }),
    fields: [stringList("findings", "Key findings (মূল তথ্য)", "One finding per row.", true)],
  },
  {
    type: ContentType.CHAPTER,
    label: "Special chapter",
    labelBn: "বিশেষ চ্যাপ্টার",
    description: "A day, festival or campaign on /special, with its own colors, timeline and numbers.",
    icon: "CalendarHeart",
    detailPath: "/special/:slug",
    group: "special",
    subtype: null,
    core: core({
      excerpt: { label: "Intro", required: true },
      featuredImage: "required",
      featuredImageLabel: "Cover image",
    }),
    fields: [
      {
        key: "collection",
        label: "Collection",
        kind: "select",
        required: true,
        options: CHAPTER_COLLECTIONS.map(({ value, label }) => ({ value, label })),
      },
      {
        key: "subcategory",
        label: "Occasion",
        kind: "select",
        required: true,
        dependsOn: "collection",
        optionsByParent: Object.fromEntries(
          CHAPTER_COLLECTIONS.map((c) => [c.value, c.subs.map((s) => ({ value: s, label: s }))]),
        ),
      },
      { key: "start", label: "Start date", kind: "date", required: true },
      { key: "end", label: "End date", kind: "date", help: "For multi-day campaigns." },
      { key: "themeBg", label: "Theme color", kind: "color", required: true, defaultValue: "#0b4a63" },
      { key: "themeAccent", label: "Accent color", kind: "color", required: true, defaultValue: "#6fd0e2" },
      {
        key: "timeline",
        label: "Timeline",
        kind: "objectList",
        itemFields: [
          { key: "year", label: "Year", kind: "text", required: true },
          { key: "text", label: "Event", kind: "text", required: true },
        ],
      },
      {
        key: "stats",
        label: "Key numbers",
        kind: "objectList",
        itemFields: [
          { key: "value", label: "Value", kind: "text", required: true },
          { key: "label", label: "Label", kind: "text", required: true },
        ],
      },
      { key: "popular", label: "Popular (reader favourite)", kind: "boolean" },
    ],
  },
  {
    type: ContentType.BANNER,
    label: "Banner / featured block",
    labelBn: "ব্যানার",
    description: "A free-form promo with an image and call-to-action, for hero and featured sections.",
    icon: "Megaphone",
    detailPath: null,
    group: "general",
    subtype: null,
    core: core({
      subtitle: { label: "Subtitle" },
      excerpt: { label: "Text", required: false },
      featuredImage: "required",
      ctas: true,
      links: true,
    }),
    fields: [KICKER, { key: "linkUrl", label: "Link (where the banner goes)", kind: "url" }],
  },
];

const BY_TYPE = new Map(CONTENT_TYPES.map((def) => [def.type, def]));

export function getContentTypeDef(type: ContentType): ContentTypeDef {
  const def = BY_TYPE.get(type);
  if (!def) throw new Error(`Unknown content type ${type}`);
  return def;
}

export function contentDetailPath(type: ContentType, slug: string): string | null {
  const path = getContentTypeDef(type).detailPath;
  return path ? path.replace(":slug", encodeURIComponent(slug)) : null;
}

export function subtypeLabel(type: ContentType, subtype: string | null | undefined): string | null {
  if (!subtype) return null;
  return getContentTypeDef(type).subtype?.options.find((o) => o.value === subtype)?.label ?? null;
}

export function optionLabel(options: FieldOption[], value: unknown): string | null {
  return options.find((o) => o.value === value)?.label ?? null;
}

// ─── Validation of `data` from the field definitions ─────────────────────────

/**
 * An uploaded audio file as stored in `data`: only files written by the audio
 * upload endpoint (audio/<uuid>.<ext>) are accepted. The URL is never stored;
 * it is derived from the path when the item is read.
 */
const audioValueSchema = z.object({
  path: z.string().regex(AUDIO_PATH_RE, "Upload the audio file again"),
  mimeType: z.enum(Object.keys(ALLOWED_AUDIO_TYPES) as [AllowedAudioMime, ...AllowedAudioMime[]]),
  size: z.number().int().min(1),
  originalName: z.string().trim().max(255).default(""),
  /** Seconds, read by the browser when the file was uploaded. */
  duration: z.number().min(0).max(86_400).optional(),
  /** Optional label shown on the player, e.g. "প্রতিবেদনটি শুনুন". */
  title: z.string().trim().max(120).optional(),
});

function fieldSchema(field: FieldDef): z.ZodType {
  const text = (max: number) => z.string().trim().max(field.max ?? max);
  switch (field.kind) {
    case "text":
      return text(500);
    case "textarea":
      return text(20_000);
    case "url":
      return z.union([z.url().max(1000), z.literal("")]);
    case "color":
      return z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #0b4a63");
    case "date":
      return z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
    case "number":
      return z.coerce.number().int().min(0).max(1_000_000);
    case "boolean":
      return z.boolean();
    case "image":
      return z.uuid("Pick an image from the media library");
    case "audio":
      return audioValueSchema;
    case "select":
      return z.string().max(200);
    case "stringList":
      return z.array(z.string().trim().min(1).max(2000)).max(100);
    case "objectList":
      return z
        .array(z.object(Object.fromEntries((field.itemFields ?? []).map((f) => [f.key, fieldSchema(f)]))))
        .max(100);
  }
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

/**
 * Validates and normalises an item's type-specific data. Unknown keys are
 * dropped, empty optional values removed. When `requireAll` is false (drafts)
 * required fields may still be empty.
 */
export function validateContentData(
  type: ContentType,
  raw: unknown,
  { requireAll }: { requireAll: boolean },
): { data: Record<string, unknown>; errors: { path: string; message: string }[] } {
  const def = getContentTypeDef(type);
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  const errors: { path: string; message: string }[] = [];

  for (const field of def.fields) {
    const value = input[field.key];
    if (isEmpty(value)) {
      if (requireAll && field.required) errors.push({ path: `data.${field.key}`, message: `${field.label} is required` });
      continue;
    }
    const parsed = fieldSchema(field).safeParse(value);
    if (!parsed.success) {
      errors.push({ path: `data.${field.key}`, message: `${field.label}: ${parsed.error.issues[0]?.message ?? "invalid"}` });
      continue;
    }
    if (field.kind === "select") {
      const options = field.dependsOn
        ? (field.optionsByParent?.[String(input[field.dependsOn] ?? "")] ?? [])
        : (field.options ?? []);
      if (!options.some((o) => o.value === parsed.data)) {
        errors.push({ path: `data.${field.key}`, message: `${field.label}: choose one of the listed options` });
        continue;
      }
    }
    data[field.key] = parsed.data;
  }
  return { data, errors };
}

/** Every image id referenced from `data` (for media usage tracking). */
export function imageIdsInData(type: ContentType, data: Record<string, unknown>): string[] {
  return getContentTypeDef(type)
    .fields.filter((f) => f.kind === "image")
    .map((f) => data[f.key])
    .filter((v): v is string => typeof v === "string");
}
