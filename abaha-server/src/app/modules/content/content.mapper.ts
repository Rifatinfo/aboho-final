import type { Prisma } from "../../../generated/prisma/client.js";
import type { ContentType } from "../../../generated/prisma/enums.js";
import { formatBnDate, formatBnDateTime, formatBnRelative } from "../../utils/bn-date.js";
import { toPublicImageUrl } from "../../utils/image-storage.js";
import { publicInteractive } from "../../utils/interactive-storage.js";
import { jsonArray, jsonObject } from "../../utils/json.js";
import { mediaRefSelect, toMediaRef, type MediaRef } from "../media/media.mapper.js";
import { containsVideo } from "./content-filter.js";
import { docImageIds, docToParagraphs, resolveDoc, toDoc } from "./content-doc.js";
import { contentDetailPath, getContentTypeDef, subtypeLabel } from "./content-types.js";

// ─── Admin list rows ─────────────────────────────────────────────────────────

export const contentSummarySelect = {
  id: true,
  type: true,
  status: true,
  slug: true,
  title: true,
  subtype: true,
  isFeatured: true,
  views: true,
  publishedAt: true,
  scheduledAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
  subcategory: { select: { id: true, name: true } },
  author: { select: { id: true, name: true } },
  authorName: true,
  featuredImage: { select: mediaRefSelect },
  thumbnail: { select: mediaRefSelect },
  createdBy: { select: { id: true, name: true } },
  updatedBy: { select: { id: true, name: true } },
  editorialStatus: true,
  writer: { select: { id: true, name: true } },
  _count: { select: { placements: true } },
} satisfies Prisma.ContentSelect;

type SummaryRecord = Prisma.ContentGetPayload<{ select: typeof contentSummarySelect }>;

export function toContentSummary(record: SummaryRecord) {
  const { _count, featuredImage, thumbnail, ...rest } = record;
  return {
    ...rest,
    typeLabel: getContentTypeDef(record.type).label,
    subtypeLabel: subtypeLabel(record.type, record.subtype),
    image: toMediaRef(thumbnail ?? featuredImage),
    placementCount: _count.placements,
    href: contentDetailPath(record.type, record.slug),
  };
}

export type ContentSummary = ReturnType<typeof toContentSummary>;

// ─── Full record (admin editor + public API) ─────────────────────────────────

export const contentFullInclude = {
  category: { select: { id: true, name: true, slug: true, parentId: true } },
  subcategory: { select: { id: true, name: true, slug: true, parentId: true } },
  author: { include: { avatar: { select: mediaRefSelect } } },
  thumbnail: { select: mediaRefSelect },
  featuredImage: { select: mediaRefSelect },
  gallery: { orderBy: { order: "asc" }, include: { image: { select: mediaRefSelect } } },
  createdBy: { select: { id: true, name: true } },
  updatedBy: { select: { id: true, name: true } },
} satisfies Prisma.ContentInclude;

export type ContentFullRecord = Prisma.ContentGetPayload<{ include: typeof contentFullInclude }>;

/** Images referenced by id from `data` image fields and body image blocks, resolved by the caller. */
export type ImageLookup = Map<string, MediaRef>;

export function publicAuthor(author: ContentFullRecord["author"]) {
  if (!author) return null;
  return {
    id: author.id,
    slug: author.slug,
    name: author.name,
    designation: author.designation,
    column: author.column,
    avatar: toMediaRef(author.avatar),
  };
}

const YOUTUBE_RE = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function youtubeIdFrom(url: string | null | undefined): string | null {
  if (!url) return null;
  return YOUTUBE_RE.exec(url)?.[1] ?? null;
}

/** Adds the public URL to every audio value in `data` (only the storage path is stored). */
export function withAudioUrls(type: ContentType, data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...data };
  for (const field of getContentTypeDef(type).fields) {
    const value = data[field.key] as { path?: unknown } | undefined;
    if (field.kind === "audio" && value && typeof value.path === "string") {
      out[field.key] = { ...value, url: toPublicImageUrl(value.path) };
    }
  }
  return out;
}

/** Replaces image ids in `data` image fields with resolved image refs, and adds audio URLs. */
function resolveDataImages(type: ContentType, data: Record<string, unknown>, images: ImageLookup) {
  const out = withAudioUrls(type, data);
  for (const field of getContentTypeDef(type).fields) {
    if (field.kind === "image" && typeof data[field.key] === "string") {
      out[field.key] = images.get(data[field.key] as string) ?? null;
    }
  }
  return out;
}

/** The card shape: everything a listing section needs to render an item. */
export function toPublicCard(record: ContentFullRecord, images: ImageLookup, now = new Date()) {
  const def = getContentTypeDef(record.type);
  const data = jsonObject(record.data);
  const image = toMediaRef(record.featuredImage ?? record.thumbnail);
  const thumbnail = toMediaRef(record.thumbnail ?? record.featuredImage);
  const sLabel = subtypeLabel(record.type, record.subtype);
  // News cards are labelled by topic; everything else by its own format/category first.
  const labels = record.type === "ARTICLE" ? [record.category?.name, sLabel] : [sLabel, record.category?.name];
  const kicker = (typeof data["kicker"] === "string" && data["kicker"]) || labels.find(Boolean) || def.labelBn;
  const published = record.publishedAt ?? record.scheduledAt ?? record.updatedAt;

  return {
    id: record.id,
    slug: record.slug,
    type: record.type,
    subtype: record.subtype,
    subtypeLabel: sLabel,
    kicker,
    title: record.title,
    subtitle: record.subtitle,
    excerpt: record.excerpt,
    description: record.description,
    category: record.category ? { id: record.category.id, name: record.category.name, slug: record.category.slug } : null,
    subcategory: record.subcategory
      ? { id: record.subcategory.id, name: record.subcategory.name, slug: record.subcategory.slug }
      : null,
    author: publicAuthor(record.author),
    byline: record.author?.name ?? record.authorName ?? null,
    image: image && record.featuredImageAlt ? { ...image, alt: record.featuredImageAlt } : image,
    imageCaption: record.featuredImageCaption ?? record.featuredImage?.caption ?? null,
    thumbnail,
    videoUrl: record.videoUrl,
    youtubeId: youtubeIdFrom(record.videoUrl),
    /** A video type, the video article format, a video URL or a video embedded in the body. */
    hasVideo: containsVideo(record),
    data: resolveDataImages(record.type, data, images),
    tags: record.tags,
    views: record.views,
    readMinutes: record.readMinutes,
    isFeatured: record.isFeatured,
    publishedAt: published.toISOString(),
    dateLabel: formatBnDate(published),
    dateTimeLabel: formatBnDateTime(published),
    timeAgo: formatBnRelative(published, now),
    href: contentDetailPath(record.type, record.slug) ?? ((typeof data["linkUrl"] === "string" && data["linkUrl"]) || null),
    galleryCount: record.gallery.length,
    /** The first frames, for cards that show a small mosaic. */
    galleryPreview: record.gallery.slice(0, 3).map((g) => toPublicImageUrl(g.image.path)),
  };
}

export type PublicCard = ReturnType<typeof toPublicCard>;

/** The detail shape: the card plus the body, gallery, links and SEO. */
export function toPublicDetail(record: ContentFullRecord, images: ImageLookup, now = new Date()) {
  const doc = toDoc(record.body);
  return {
    ...toPublicCard(record, images, now),
    body: resolveDoc(doc, images),
    paragraphs: docToParagraphs(doc),
    gallery: record.gallery.map((item) => ({
      id: item.id,
      image: toMediaRef(item.image),
      caption: item.caption ?? item.image.caption,
      alt: item.alt ?? item.image.alt,
    })),
    links: jsonArray<{ label: string; url: string }>(record.links),
    ctas: jsonArray<{ label: string; url: string; style?: string }>(record.ctas),
    seo: seoOut(record.seo, images),
    /** The item's own animation files, only while it is switched on. */
    interactive: publicInteractive(record.interactive),
  };
}

export type PublicDetail = ReturnType<typeof toPublicDetail>;

export function seoOut(seo: unknown, images: ImageLookup) {
  const value = jsonObject(seo);
  const ogImageId = typeof value["ogImageId"] === "string" ? value["ogImageId"] : null;
  return {
    title: (value["title"] as string | undefined) || null,
    description: (value["description"] as string | undefined) || null,
    keywords: Array.isArray(value["keywords"]) ? (value["keywords"] as string[]) : [],
    canonicalUrl: (value["canonicalUrl"] as string | undefined) || null,
    noIndex: value["noIndex"] === true,
    ogImage: ogImageId ? (images.get(ogImageId) ?? null) : null,
  };
}

/** Ids of every image referenced from JSON (data fields, body blocks, SEO) of these records. */
export function referencedImageIds(records: Pick<ContentFullRecord, "type" | "data" | "body" | "seo">[]): string[] {
  const ids = new Set<string>();
  for (const record of records) {
    const data = jsonObject(record.data);
    for (const field of getContentTypeDef(record.type).fields) {
      if (field.kind === "image" && typeof data[field.key] === "string") ids.add(data[field.key] as string);
    }
    for (const id of docImageIds(toDoc(record.body))) ids.add(id);
    const og = jsonObject(record.seo)["ogImageId"];
    if (typeof og === "string") ids.add(og);
  }
  return [...ids];
}

export const imageRefFromPath = (image: { id: string; path: string; alt: string | null; caption: string | null; width: number | null; height: number | null }): MediaRef => ({
  id: image.id,
  url: toPublicImageUrl(image.path),
  alt: image.alt,
  caption: image.caption,
  width: image.width,
  height: image.height,
});
