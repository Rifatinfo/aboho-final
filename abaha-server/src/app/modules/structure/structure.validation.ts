import { z } from "zod";
import { ContentType, RouteKind, SectionSort, SectionSource } from "../../../generated/prisma/enums.js";
import { seoSchema } from "../category/category.validation.js";

export const idParamsSchema = z.object({ id: z.uuid("Invalid id") });

const filterValue = z.union([
  z.string().max(200),
  z.number(),
  z.boolean(),
  z.object({ $exists: z.boolean() }).strict(),
]);

export const sectionFilterSchema = z
  .object({
    subtype: z.string().max(60).optional(),
    data: z.record(z.string().max(60), filterValue).optional(),
    authorSlug: z.string().max(160).optional(),
    excludeAuthorSlug: z.string().max(160).optional(),
    ignoreRouteFilter: z.boolean().optional(),
    allowDuplicates: z.boolean().optional(),
  })
  .strict();

export const routeFilterSchema = z
  .object({
    types: z.array(z.enum(ContentType)).max(20).optional(),
    subtype: z.string().max(60).optional(),
    data: z.record(z.string().max(60), filterValue).optional(),
    categoryId: z.uuid().optional(),
  })
  .strict();

// ─── Pages ───────────────────────────────────────────────────────────────────

export const updatePageBodySchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  isVisible: z.boolean().optional(),
  order: z.number().int().min(0).max(10_000).optional(),
  seo: seoSchema.nullable().optional(),
});

// ─── Routes ──────────────────────────────────────────────────────────────────

const routeKey = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9][a-z0-9-]*$/, "Use lowercase letters, numbers and hyphens");

export const listRoutesQuerySchema = z.object({
  pageId: z.uuid().optional(),
  kind: z.enum(RouteKind).optional(),
  search: z.string().trim().min(1).max(160).optional(),
});

export const createRouteBodySchema = z.object({
  pageId: z.uuid(),
  key: routeKey,
  label: z.string().trim().min(1).max(160),
  filter: routeFilterSchema.nullable().optional(),
  isActive: z.boolean().default(true),
  order: z.number().int().min(0).max(10_000).optional(),
});

export const updateRouteBodySchema = z.object({
  label: z.string().trim().min(1).max(160).optional(),
  filter: routeFilterSchema.nullable().optional(),
  isActive: z.boolean().optional(),
  order: z.number().int().min(0).max(10_000).optional(),
});

// ─── Sections ────────────────────────────────────────────────────────────────

export const listSectionsQuerySchema = z.object({
  pageId: z.uuid().optional(),
  type: z.enum(ContentType).optional(),
});

const sectionFields = {
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  layout: z.string().trim().max(255).nullable().optional(),
  allowedTypes: z.array(z.enum(ContentType)).min(1, "Allow at least one content type").max(20),
  routeKeys: z.array(z.string().max(120)).max(100).default([]),
  maxItems: z.number().int().min(1).max(500).nullable().optional(),
  source: z.enum(SectionSource).default(SectionSource.HYBRID),
  sort: z.enum(SectionSort).default(SectionSort.LATEST),
  filter: sectionFilterSchema.nullable().optional(),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).max(10_000).optional(),
};

export const createSectionBodySchema = z.object({
  pageId: z.uuid(),
  key: routeKey.optional(),
  ...sectionFields,
});

export const updateSectionBodySchema = z.object({
  name: sectionFields.name.optional(),
  description: sectionFields.description,
  layout: sectionFields.layout,
  allowedTypes: sectionFields.allowedTypes.optional(),
  routeKeys: z.array(z.string().max(120)).max(100).optional(),
  maxItems: sectionFields.maxItems,
  source: z.enum(SectionSource).optional(),
  sort: z.enum(SectionSort).optional(),
  filter: sectionFields.filter,
  isVisible: z.boolean().optional(),
  order: sectionFields.order,
});

export const reorderBodySchema = z.object({
  items: z
    .array(z.object({ id: z.uuid(), order: z.number().int().min(0).max(100_000) }))
    .min(1)
    .max(500),
});

export const sectionPlacementsQuerySchema = z.object({ routeId: z.uuid().optional() });

export type UpdatePageBody = z.infer<typeof updatePageBodySchema>;
export type ListRoutesQuery = z.infer<typeof listRoutesQuerySchema>;
export type CreateRouteBody = z.infer<typeof createRouteBodySchema>;
export type UpdateRouteBody = z.infer<typeof updateRouteBodySchema>;
export type ListSectionsQuery = z.infer<typeof listSectionsQuerySchema>;
export type CreateSectionBody = z.infer<typeof createSectionBodySchema>;
export type UpdateSectionBody = z.infer<typeof updateSectionBodySchema>;
export type ReorderBody = z.infer<typeof reorderBodySchema>;
export type IdParams = z.infer<typeof idParamsSchema>;
