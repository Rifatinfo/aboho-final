import type { Story } from "@/components/home/home";
import type { Chapter } from "@/data/chapters";
import type { CaseStudy, FactCheck, InvestigativeReport, Verdict } from "@/data/factcheck";
import type { Author, Opinion, VideoOpinion } from "@/data/opinion";
import type { ArchivePhoto, PhotoCard, PhotoOpinion, PhotoStory } from "@/data/photos";
import type { Article, ArticleAudio, ArticleFormat, ArticleRegion } from "@/types/article";
import type { CmsAuthor, CmsCard, CmsContentType, CmsDetail } from "@/types/cms";
import type { Video, VideoCategory } from "@/types/video";
import { href } from "@/constants/routes";
import type { FactEntry } from "@/utils/factcheck";
import type { PhotoEntry } from "@/utils/photos";

/**
 * Converts CMS records into the types the site's components already render,
 * so the design stays exactly as it is while the content comes from the CMS.
 */

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const img = (card: CmsCard) => card.image?.url ?? card.thumbnail?.url ?? "";
const isDetail = (card: CmsCard): card is CmsDetail => "paragraphs" in card;
const paragraphs = (card: CmsCard) => (isDetail(card) ? card.paragraphs : card.excerpt ? [card.excerpt] : []);

/** The audio uploaded for an item (data.audio), when it has one the browser can play. */
function audioOf(card: CmsCard): ArticleAudio | undefined {
  const a = card.data.audio as { url?: unknown; duration?: unknown; title?: unknown; mimeType?: unknown } | null | undefined;
  if (!a || typeof a.url !== "string" || !/^https?:\/\//.test(a.url)) return undefined;
  return {
    url: a.url,
    duration: typeof a.duration === "number" && a.duration > 0 ? a.duration : undefined,
    title: str(a.title) || undefined,
    mimeType: str(a.mimeType) || undefined,
  };
}

const REGIONS: Record<string, ArticleRegion> = { national: "জাতীয়", country: "সারাদেশ", international: "আন্তর্জাতিক" };

export function toArticle(card: CmsCard): Article {
  return {
    id: card.slug,
    category: card.category?.name ?? card.kicker,
    format: (card.subtypeLabel ?? "প্রতিবেদন") as ArticleFormat,
    region: REGIONS[str(card.data.region)] ?? "জাতীয়",
    title: card.title,
    deck: card.excerpt ?? "",
    author: card.byline ?? "",
    authorImage: card.author?.avatar?.url || undefined,
    authorDesignation: card.author?.designation || undefined,
    authorHref: card.author?.column ? href.author(card.author.slug) : undefined,
    time: card.timeAgo,
    publishedAt: card.dateTimeLabel,
    image: img(card),
    caption: card.imageCaption ?? "",
    views: card.views,
    readMinutes: card.readMinutes ?? 1,
    body: paragraphs(card),
    quote: str(card.data.quote) || undefined,
    blocks: isDetail(card) ? card.body : undefined,
    audio: audioOf(card),
    interactive: isDetail(card) ? card.interactive : undefined,
  };
}

/** Home-page card shape. */
export function toStory(card: CmsCard): Story {
  return {
    id: card.slug,
    title: card.title,
    category: card.kicker,
    image: img(card),
    time: card.timeAgo,
    excerpt: card.excerpt ?? card.description ?? undefined,
    duration: str(card.data.duration) || undefined,
    youtubeId: card.youtubeId ?? undefined,
    author: card.byline ?? undefined,
    href: card.href ?? undefined,
  };
}

export function toVideo(card: CmsCard): Video {
  const badge = str(card.data.badge);
  return {
    id: card.slug,
    category: (card.subtypeLabel ?? card.kicker) as VideoCategory,
    title: card.title,
    description: card.description ?? card.excerpt ?? "",
    duration: str(card.data.duration),
    views: card.views,
    time: card.timeAgo,
    date: card.dateLabel,
    image: img(card),
    badge: badge === "ফিচার্ড" || badge === "লাইভ" ? badge : undefined,
    trending: card.data.trending === true,
    youtubeId: card.youtubeId ?? undefined,
  };
}

export function toPhotoStory(card: CmsCard): PhotoStory {
  return {
    id: card.slug,
    title: card.title,
    description: card.excerpt ?? "",
    photographer: str(card.data.photographer),
    location: str(card.data.location),
    date: card.dateLabel,
    count: typeof card.data.count === "number" ? card.data.count : Math.max(1, card.galleryCount),
    image: img(card),
    tall: card.data.tall === true,
    frames: isDetail(card)
      ? card.gallery
          .filter((g) => g.image)
          .map((g, i) => ({ id: `${card.slug}-${i + 1}`, image: g.image!.url, caption: g.caption ?? card.excerpt ?? card.title }))
      : card.galleryPreview?.length
        ? card.galleryPreview.map((url, i) => ({ id: `${card.slug}-${i + 1}`, image: url, caption: card.excerpt ?? card.title }))
        : undefined,
  };
}

export function toArchivePhoto(card: CmsCard): ArchivePhoto {
  return {
    id: card.slug,
    year: str(card.data.archiveYear),
    title: card.title,
    description: card.excerpt ?? "",
    location: str(card.data.location),
    image: img(card),
  };
}

export function toPhotoCard(card: CmsCard): PhotoCard {
  return {
    id: card.slug,
    kind: (card.subtype ?? "photo") as PhotoCard["kind"],
    topic: str(card.data.topic, card.kicker),
    headline: card.title,
    stat: str(card.data.stat) || undefined,
    statLabel: str(card.data.statLabel) || undefined,
    compare: list<{ label: string; value: string }>(card.data.compare),
    quoteBy: str(card.data.quoteBy) || undefined,
    image: card.image?.url,
    source: str(card.data.source),
    date: card.dateLabel,
    context: card.description ?? "",
  };
}

export function toAuthor(author: CmsAuthor): Author {
  return {
    id: author.slug,
    name: author.name,
    designation: author.designation ?? "",
    avatar: author.avatar?.url,
    column: author.column ?? undefined,
  };
}

export function toPhotoOpinion(card: CmsCard): PhotoOpinion {
  const avatar = card.data.avatar as { url?: string } | null | undefined;
  return {
    id: card.slug,
    title: card.title,
    summary: card.excerpt ?? "",
    author: card.author?.name ?? card.byline ?? "",
    role: card.author?.designation ?? str(card.data.role),
    avatar: card.author?.avatar?.url ?? avatar?.url ?? "",
    image: img(card),
    date: card.dateLabel,
    readMinutes: card.readMinutes ?? 1,
    body: paragraphs(card),
  };
}

/** A photo-section item as the detail page's entry union (plus the writer, for comments). */
export function photoEntryFromCms(item: CmsDetail): { entry: PhotoEntry; author?: Author } {
  if (item.type === "PHOTO_CARD") return { entry: { kind: "card", card: toPhotoCard(item) } };
  if (item.type === "PHOTO_COMMENT") {
    const opinion = toPhotoOpinion(item);
    return {
      entry: { kind: "comment", opinion },
      author: item.author ? toAuthor(item.author) : { id: item.slug, name: opinion.author, designation: opinion.role, avatar: opinion.avatar || undefined },
    };
  }
  const story = toPhotoStory(item);
  const year = str(item.data.archiveYear);
  // Archive frames are titled "<year>: <title>" on their own page, as before.
  return year
    ? { entry: { kind: "story", story: { ...story, title: `${year}: ${story.title}`, date: year }, source: "archive" } }
    : { entry: { kind: "story", story, source: "story" } };
}

export function toOpinion(card: CmsCard): Opinion {
  return {
    id: card.slug,
    title: card.title,
    excerpt: card.excerpt ?? "",
    authorId: card.author?.slug ?? "a-editor",
    author: card.author ? toAuthor(card.author) : undefined,
    readMinutes: card.readMinutes ?? 1,
    date: card.dateLabel,
    image: card.image?.url,
    tags: [],
    body: paragraphs(card),
    quote: str(card.data.quote) || undefined,
    blocks: isDetail(card) ? card.body : undefined,
    audio: audioOf(card),
    interactive: isDetail(card) ? card.interactive : undefined,
  };
}

export function toHouseEditorial(card: CmsCard) {
  return {
    id: card.slug,
    title: card.title,
    excerpt: card.excerpt ?? "",
    readMinutes: card.readMinutes ?? 1,
    image: card.image?.url ?? "",
    date: card.dateLabel,
    // Listing cards carry no body; the excerpt stands in until the page opens.
    paragraphs: paragraphs(card),
  };
}

export function toVideoOpinion(card: CmsCard): VideoOpinion {
  return {
    id: card.slug,
    title: card.title,
    speaker: str(card.data.speaker, card.author?.name ?? ""),
    role: str(card.data.role, card.author?.designation ?? ""),
    duration: str(card.data.duration),
    date: card.dateLabel,
    image: img(card),
    views: card.views,
    description: card.description ?? "",
  };
}

export function toFactCheck(card: CmsCard): FactCheck {
  return {
    id: card.slug,
    claim: str(card.data.claim),
    circulatedOn: str(card.data.circulatedOn),
    headline: card.title,
    evidence: str(card.data.evidence),
    sources: list<string>(card.data.sources),
    verdict: (str(card.data.verdict, "unverified") as Verdict) || "unverified",
    date: card.dateLabel,
    image: img(card),
  };
}

export function toInvestigation(card: CmsCard) {
  return {
    id: card.slug,
    label: str(card.data.label, "বিশেষ অনুসন্ধান") || "বিশেষ অনুসন্ধান",
    title: card.title,
    summary: card.excerpt ?? "",
    researcher: str(card.data.researcher),
    lead: str(card.data.lead),
    date: card.dateLabel,
    image: img(card),
    body: paragraphs(card),
    method: list<string>(card.data.method),
    stats: list<{ value: string; label: string }>(card.data.stats),
  };
}

export function toMediaReport(card: CmsCard) {
  return {
    id: card.slug,
    title: card.title,
    summary: card.excerpt ?? "",
    date: card.dateLabel,
    image: img(card),
    finding: str(card.data.finding),
    body: paragraphs(card),
  };
}

export function toAnalysis(card: CmsCard) {
  return {
    id: card.slug,
    title: card.title,
    body: paragraphs(card),
    image: img(card),
    summary: card.excerpt ?? "",
    expert: { name: str(card.data.expertName), role: str(card.data.expertRole), quote: str(card.data.expertQuote) },
    date: card.dateLabel,
  };
}

export function toCaseStudy(card: CmsCard): CaseStudy {
  return {
    id: card.slug,
    title: card.title,
    cover: img(card),
    context: str(card.data.context),
    question: str(card.data.question),
    method: str(card.data.method),
    findings: list<string>(card.data.findings),
    references: list<string>(card.data.references),
    conclusion: str(card.data.conclusion),
    date: card.dateLabel,
  };
}

export function toInvestigativeReport(card: CmsCard): InvestigativeReport {
  return {
    id: card.slug,
    title: card.title,
    summary: card.excerpt ?? "",
    date: card.dateLabel,
    image: img(card),
    body: paragraphs(card),
    findings: list<string>(card.data.findings),
  };
}

export const FACT_TYPES: CmsContentType[] = ["FACT_CHECK", "INVESTIGATION", "MEDIA_WATCH", "ANALYSIS", "CASE_STUDY", "INVESTIGATIVE_REPORT"];

/** Any fact-check family item as the detail page's entry union. */
export function toFactEntry(card: CmsCard): FactEntry | null {
  switch (card.type) {
    case "FACT_CHECK":
      return { kind: "claim", item: toFactCheck(card) };
    case "INVESTIGATION":
      return { kind: "investigation", item: toInvestigation(card) };
    case "MEDIA_WATCH":
      return { kind: "media", item: toMediaReport(card) };
    case "ANALYSIS":
      return { kind: "analysis", item: toAnalysis(card) };
    case "CASE_STUDY":
      return { kind: "case", item: toCaseStudy(card) };
    case "INVESTIGATIVE_REPORT":
      return { kind: "report", item: toInvestigativeReport(card) };
    default:
      return null;
  }
}

export function toChapter(card: CmsCard): Chapter {
  return {
    id: card.slug,
    title: card.title,
    intro: card.excerpt ?? "",
    collection: str(card.data.collection),
    subcategory: str(card.data.subcategory),
    cover: img(card),
    theme: { bg: str(card.data.themeBg, "#0b4a63"), accent: str(card.data.themeAccent, "#6fd0e2") },
    start: str(card.data.start, card.publishedAt.slice(0, 10)),
    end: str(card.data.end) || undefined,
    featured: card.isFeatured,
    popular: card.data.popular === true,
    timeline: list<{ year: string; text: string }>(card.data.timeline),
    stats: list<{ value: string; label: string }>(card.data.stats),
  };
}

/** The items of one composed section (empty when the section is not on this route). */
export const sectionItems = (sections: Record<string, { items: CmsCard[] }> | undefined, key: string) => sections?.[key]?.items ?? [];
