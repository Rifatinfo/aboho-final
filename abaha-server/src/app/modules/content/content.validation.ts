import { z } from "zod";
import { ContentStatus, ContentType } from "../../../generated/prisma/enums.js";
import { paginationQuerySchema } from "../../utils/pagination.js";
import { SLUG_PATTERN } from "../../utils/slug.js";
import { seoSchema } from "../category/category.validation.js";
import { richBodySchema } from "./content-doc.js";

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const contentIdParamsSchema = z.object({ id: z.uuid("Invalid content id") });

export const placementInputSchema = z.object({
  sectionId: z.uuid(),
  routeId: z.uuid(),
  order: z.number().int().min(0).max(100_000).default(0),
  isPinned: z.boolean().default(false),
  isVisible: z.boolean().default(true),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
});

export type PlacementInput = z.infer<typeof placementInputSchema>;

const linkSchema = z.object({
  label: z.string().trim().min(1, "Link label is required").max(200),
  url: z.string().trim().min(1).max(1000).regex(/^(https?:\/\/|\/)/, "Links must start with http(s):// or /"),
});

const ctaSchema = linkSchema.extend({ style: z.enum(["primary", "secondary", "link"]).default("primary") });

/** Fields shared by create and update. Requiredness per type is checked in the service. */
const contentFields = {
  title: z.string().trim().min(1, "Title is required").max(500),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(200)
    .regex(SLUG_PATTERN, "Use letters, numbers and single hyphens only")
    .optional(),
  subtitle: optionalText(500),
  excerpt: optionalText(5000),
  description: optionalText(20_000),
  body: richBodySchema.optional(),
  subtype: optionalText(60),
  data: z.record(z.string(), z.unknown()).optional(),
  categoryId: z.uuid().nullable().optional(),
  subcategoryId: z.uuid().nullable().optional(),
  authorId: z.uuid().nullable().optional(),
  authorName: optionalText(200),
  thumbnailId: z.uuid().nullable().optional(),
  featuredImageId: z.uuid().nullable().optional(),
  featuredImageAlt: optionalText(500),
  featuredImageCaption: optionalText(1000),
  gallery: z
    .array(
      z.object({
        imageId: z.uuid(),
        caption: optionalText(1000),
        alt: optionalText(500),
      }),
    )
    .max(200)
    .optional(),
  videoUrl: z.union([z.url().max(1000), z.literal("")]).nullable().optional(),
  links: z.array(linkSchema).max(30).optional(),
  ctas: z.array(ctaSchema).max(10).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  seo: seoSchema.nullable().optional(),
  // The item's custom animation: an uploaded package, on or off (administrators only).
  interactive: z.object({ packageId: z.uuid(), enabled: z.boolean().default(false) }).nullable().optional(),
  readMinutes: z.number().int().min(1).max(600).nullable().optional(),
  views: z.number().int().min(0).max(1_000_000_000).optional(),
  isFeatured: z.boolean().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  placements: z.array(placementInputSchema).max(100).optional(),
  // What to do with the item after saving.
  intent: z.enum(["save", "draft", "publish", "schedule"]).default("save"),
  scheduledAt: z.coerce.date().nullable().optional(),
};

export const createContentBodySchema = z.object({ type: z.enum(ContentType), ...contentFields });

export const updateContentBodySchema = z.object({
  ...contentFields,
  title: contentFields.title.optional(),
  // Optimistic concurrency: reject the save when someone else changed the item meanwhile.
  expectedUpdatedAt: z.coerce.date().optional(),
});

export const listContentQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(200).optional(),
  status: z.enum(ContentStatus).optional(),
  type: z.enum(ContentType).optional(),
  categoryId: z.uuid().optional(),
  authorId: z.uuid().optional(),
  sectionId: z.uuid().optional(),
  featured: z.stringbool().optional(),
  sortBy: z.enum(["updatedAt", "createdAt", "publishedAt", "title", "views"]).default("updatedAt"),
});

export const scheduleBodySchema = z.object({ scheduledAt: z.coerce.date() });

export const bulkActionBodySchema = z.object({
  ids: z.array(z.uuid()).min(1).max(100),
  action: z.enum(["publish", "unpublish", "archive", "restore", "delete", "feature", "unfeature"]),
});

export const placementCheckBodySchema = z.object({
  contentId: z.uuid().optional(),
  type: z.enum(ContentType),
  subtype: z.string().max(60).nullable().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
  categoryId: z.uuid().nullable().optional(),
  subcategoryId: z.uuid().nullable().optional(),
  authorId: z.uuid().nullable().optional(),
  videoUrl: z.string().max(1000).nullable().optional(),
  /** The editor's unsaved body embeds a video (text-only sections are then locked). */
  hasVideo: z.boolean().optional(),
});

export const updatePlacementsBodySchema = z.object({ placements: z.array(placementInputSchema).max(100) });

export const reorderPlacementsBodySchema = z.object({
  sectionId: z.uuid(),
  routeId: z.uuid(),
  items: z
    .array(z.object({ id: z.uuid(), order: z.number().int().min(0).max(100_000), isPinned: z.boolean().optional() }))
    .max(500),
});

export const placementIdParamsSchema = z.object({ placementId: z.uuid() });

export const updatePlacementBodySchema = z.object({
  order: z.number().int().min(0).max(100_000).optional(),
  isPinned: z.boolean().optional(),
  isVisible: z.boolean().optional(),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
});

export type CreateContentBody = z.infer<typeof createContentBodySchema>;
export type UpdateContentBody = z.infer<typeof updateContentBodySchema>;
export type ListContentQuery = z.infer<typeof listContentQuerySchema>;
export type ContentIdParams = z.infer<typeof contentIdParamsSchema>;
export type BulkActionBody = z.infer<typeof bulkActionBodySchema>;
export type PlacementCheckBody = z.infer<typeof placementCheckBodySchema>;
export type ReorderPlacementsBody = z.infer<typeof reorderPlacementsBodySchema>;
export type UpdatePlacementBody = z.infer<typeof updatePlacementBodySchema>;

export const addPlacementBodySchema = z.object({
  contentId: z.uuid(),
  sectionId: z.uuid(),
  routeId: z.uuid(),
  isPinned: z.boolean().default(false),
});
