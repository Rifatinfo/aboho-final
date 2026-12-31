import type { ContentDetail, ContentType, ContentTypeDef, FieldDef, InteractiveValue, MediaRef, PlacementInput, RichDoc, SeoValue } from "@/types/cms";
import { emptyDoc, isDocEmpty } from "@/components/editor/doc";

export interface GalleryRow {
  imageId: string;
  caption: string;
  alt: string;
}

export interface ContentForm {
  id: string | null;
  type: ContentType | null;
  status: ContentDetail["status"] | null;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  description: string;
  body: RichDoc;
  subtype: string;
  data: Record<string, unknown>;
  categoryId: string | null;
  subcategoryId: string | null;
  authorId: string | null;
  authorName: string;
  thumbnailId: string | null;
  featuredImageId: string | null;
  featuredImageAlt: string;
  featuredImageCaption: string;
  gallery: GalleryRow[];
  videoUrl: string;
  links: { label: string; url: string }[];
  ctas: { label: string; url: string; style: string }[];
  tags: string[];
  seo: SeoValue;
  /** Missing in copies kept by an older version of this page (then it is left as saved). */
  interactive?: InteractiveValue | null;
  readMinutes: number | null;
  views: number;
  isFeatured: boolean;
  publishedAt: string | null;
  scheduledAt: string | null;
  placements: PlacementInput[];
  /** Resolved images by id (for previews of everything referenced by id). */
  images: Record<string, MediaRef>;
  updatedAt: string | null;
}

export function emptyForm(type: ContentType | null = null): ContentForm {
  return {
    id: null,
    type,
    status: null,
    title: "",
    slug: "",
    subtitle: "",
    excerpt: "",
    description: "",
    body: emptyDoc(),
    subtype: "",
    data: {},
    categoryId: null,
    subcategoryId: null,
    authorId: null,
    authorName: "",
    thumbnailId: null,
    featuredImageId: null,
    featuredImageAlt: "",
    featuredImageCaption: "",
    gallery: [],
    videoUrl: "",
    links: [],
    ctas: [],
    tags: [],
    seo: {},
    interactive: null,
    readMinutes: null,
    views: 0,
    isFeatured: false,
    publishedAt: null,
    scheduledAt: null,
    placements: [],
    images: {},
    updatedAt: null,
  };
}

/** Fills defaults declared by the type's fields (e.g. chapter theme colors). */
export function withTypeDefaults(form: ContentForm, def: ContentTypeDef): ContentForm {
  const data = { ...form.data };
  for (const field of def.fields) {
    if (field.defaultValue !== undefined && data[field.key] === undefined) data[field.key] = field.defaultValue;
  }
  return { ...form, data, body: def.core.body ? form.body : emptyDoc() };
}

export function formFromDetail(detail: ContentDetail): ContentForm {
  const images: Record<string, MediaRef> = { ...detail.images };
  if (detail.featuredImage) images[detail.featuredImage.id] = detail.featuredImage;
  if (detail.thumbnail) images[detail.thumbnail.id] = detail.thumbnail;
  detail.gallery.forEach((g) => (images[g.image.id] = g.image));
  return {
    id: detail.id,
    type: detail.type,
    status: detail.status,
    title: detail.title,
    slug: detail.slug,
    subtitle: detail.subtitle ?? "",
    excerpt: detail.excerpt ?? "",
    description: detail.description ?? "",
    body: detail.body?.type === "doc" ? detail.body : emptyDoc(),
    subtype: detail.subtype ?? "",
    data: detail.data ?? {},
    categoryId: detail.categoryId,
    subcategoryId: detail.subcategoryId,
    authorId: detail.authorId,
    authorName: detail.authorName ?? "",
    thumbnailId: detail.thumbnailId,
    featuredImageId: detail.featuredImageId,
    featuredImageAlt: detail.featuredImageAlt ?? "",
    featuredImageCaption: detail.featuredImageCaption ?? "",
    gallery: detail.gallery.map((g) => ({ imageId: g.imageId, caption: g.caption ?? "", alt: g.alt ?? "" })),
    videoUrl: detail.videoUrl ?? "",
    links: detail.links ?? [],
    ctas: (detail.ctas ?? []).map((c) => ({ ...c, style: c.style ?? "primary" })),
    tags: detail.tags,
    seo: detail.seo ?? {},
    interactive: detail.interactive ?? null,
    readMinutes: detail.readMinutes,
    views: detail.views,
    isFeatured: detail.isFeatured,
    publishedAt: detail.publishedAt,
    scheduledAt: detail.scheduledAt,
    placements: detail.placements.map((p) => ({
      sectionId: p.sectionId,
      routeId: p.routeId,
      order: p.order,
      isPinned: p.isPinned,
      isVisible: p.isVisible,
      startsAt: p.startsAt,
      endsAt: p.endsAt,
    })),
    images,
    updatedAt: detail.updatedAt,
  };
}

const blank = (value: string | null | undefined) => !value || value.trim() === "";
const emptyValue = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/** Drops empty rows/values so drafts don't fail validation on half-filled lists. */
function cleanData(def: ContentTypeDef, data: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  const cleanField = (field: FieldDef, value: unknown): unknown => {
    if (field.kind === "stringList") return (Array.isArray(value) ? value : []).map((v) => String(v).trim()).filter(Boolean);
    if (field.kind === "objectList") {
      return (Array.isArray(value) ? value : []).filter(
        (row) => row && typeof row === "object" && Object.values(row as object).some((v) => !emptyValue(v)),
      );
    }
    if (field.kind === "number") return value === "" || value === null || value === undefined ? undefined : Number(value);
    if (field.kind === "audio") {
      // The URL is derived by the API; only the stored file details are sent.
      if (!value || typeof value !== "object") return undefined;
      const stored: Record<string, unknown> = { ...(value as Record<string, unknown>) };
      delete stored.url;
      return stored;
    }
    if (typeof value === "string") return value.trim();
    return value;
  };
  for (const field of def.fields) {
    const value = cleanField(field, data[field.key]);
    if (!emptyValue(value) && value !== false) out[field.key] = value;
  }
  return out;
}


function cleanSeo(seo: SeoValue): SeoValue | null {
  const out: SeoValue = {};
  if (seo.title?.trim()) out.title = seo.title.trim();
  if (seo.description?.trim()) out.description = seo.description.trim();
  if (seo.keywords?.length) out.keywords = seo.keywords;
  if (seo.canonicalUrl?.trim()) out.canonicalUrl = seo.canonicalUrl.trim();
  if (seo.ogImageId) out.ogImageId = seo.ogImageId;
  if (seo.noIndex) out.noIndex = true;
  return Object.keys(out).length ? out : null;
}

/** The request body for create/update/preview. */
export function toPayload(form: ContentForm, def: ContentTypeDef) {
  const core = def.core;
  return {
    type: form.type!,
    title: form.title.trim(),
    ...(form.slug.trim() && { slug: form.slug.trim().toLowerCase() }),
    subtitle: core.subtitle ? form.subtitle.trim() || null : null,
    excerpt: core.excerpt ? form.excerpt.trim() || null : null,
    description: core.description ? form.description.trim() || null : null,
    body: core.body ? form.body : null,
    subtype: def.subtype ? form.subtype || null : null,
    data: cleanData(def, form.data),
    categoryId: form.categoryId,
    subcategoryId: form.subcategoryId,
    authorId: core.author === "none" || core.author === "text" ? null : form.authorId,
    authorName: core.author === "none" || core.author === "profile" || core.author === "profile-required" ? null : form.authorName.trim() || null,
    thumbnailId: core.thumbnail ? form.thumbnailId : null,
    featuredImageId: core.featuredImage === "none" ? null : form.featuredImageId,
    featuredImageAlt: form.featuredImageAlt.trim() || null,
    featuredImageCaption: form.featuredImageCaption.trim() || null,
    gallery: core.gallery ? form.gallery.map((g) => ({ imageId: g.imageId, caption: g.caption.trim() || null, alt: g.alt.trim() || null })) : [],
    videoUrl: core.video === "none" ? null : form.videoUrl.trim() || null,
    links: core.links ? form.links.filter((l) => l.label.trim() && l.url.trim()) : [],
    ctas: core.ctas ? form.ctas.filter((l) => l.label.trim() && l.url.trim()) : [],
    tags: form.tags,
    seo: cleanSeo(form.seo),
    ...(form.interactive !== undefined && {
      interactive: core.body && form.interactive ? { packageId: form.interactive.packageId, enabled: form.interactive.enabled } : null,
    }),
    readMinutes: form.readMinutes,
    ...(core.views && { views: form.views }),
    isFeatured: form.isFeatured,
    ...(form.publishedAt && { publishedAt: form.publishedAt }),
    placements: form.placements,
  };
}

/**
 * The same requirements the API enforces before publishing, so problems show
 * inline before a request is made. Keys match the API's error paths.
 */
export function validateForPublish(form: ContentForm, def: ContentTypeDef): Record<string, string> {
  const errors: Record<string, string> = {};
  const core = def.core;
  if (blank(form.title)) errors.title = `${core.titleLabel} is required`;
  if (def.subtype?.required && !form.subtype) errors.subtype = `${def.subtype.label} is required`;
  if (core.excerpt?.required && blank(form.excerpt)) errors.excerpt = `${core.excerpt.label} is required`;
  if (core.description?.required && blank(form.description)) errors.description = `${core.description.label} is required`;
  if (core.body?.required && isDocEmpty(form.body)) errors.body = `${core.body.label} is required`;
  if (core.category === "required" && !form.categoryId) errors.categoryId = "Choose a category";
  if (core.featuredImage === "required" && !form.featuredImageId) errors.featuredImageId = `${core.featuredImageLabel} is required`;
  if (core.video === "required" && blank(form.videoUrl)) errors.videoUrl = "A video URL is required";
  if (core.author === "profile-required" && !form.authorId) errors.authorId = "Choose an author";
  const data = cleanData(def, form.data);
  for (const field of def.fields) {
    if (field.required && emptyValue(data[field.key])) errors[`data.${field.key}`] = `${field.label} is required`;
  }
  return errors;
}

/** Problems that block even saving a draft (malformed values). */
export function validateForSave(form: ContentForm): Record<string, string> {
  const errors: Record<string, string> = {};
  if (blank(form.title)) errors.title = "Give it a title first";
  if (form.videoUrl.trim() && !/^https?:\/\/\S+$/.test(form.videoUrl.trim())) errors.videoUrl = "Enter a full URL starting with https://";
  if (form.slug.trim() && !/^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u.test(form.slug.trim().toLowerCase())) {
    errors.slug = "Use letters, numbers and single hyphens only";
  }
  form.links.forEach((l, i) => {
    if (l.url.trim() && !/^(https?:\/\/|\/)/.test(l.url.trim())) errors[`links.${i}`] = "Links must start with https:// or /";
  });
  return errors;
}
