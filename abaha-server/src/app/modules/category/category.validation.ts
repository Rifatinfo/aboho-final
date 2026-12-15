import { z } from "zod";
import { SLUG_PATTERN } from "../../utils/slug.js";

export const seoSchema = z
  .object({
    title: z.string().trim().max(200).optional(),
    description: z.string().trim().max(500).optional(),
    keywords: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
    canonicalUrl: z.union([z.url().max(1000), z.literal("")]).optional(),
    ogImageId: z.uuid().nullable().optional(),
    noIndex: z.boolean().optional(),
  })
  .strict();

export type SeoInput = z.infer<typeof seoSchema>;

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(160)
  .regex(SLUG_PATTERN, "Use letters, numbers and single hyphens only");

export const categoryIdParamsSchema = z.object({ id: z.uuid("Invalid category id") });

export const listCategoriesQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  // "root" = main categories only, "sub" = subcategories only.
  level: z.enum(["all", "root", "sub"]).default("all"),
  parentId: z.uuid().optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
});

export const createCategoryBodySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: slug.optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  parentId: z.uuid().nullable().optional(),
  order: z.number().int().min(0).max(100_000).optional(),
  isActive: z.boolean().default(true),
  showInMenu: z.boolean().default(true),
  seo: seoSchema.nullable().optional(),
});

export const updateCategoryBodySchema = createCategoryBodySchema.partial().extend({
  isActive: z.boolean().optional(),
  showInMenu: z.boolean().optional(),
});

export const reorderCategoriesBodySchema = z.object({
  items: z
    .array(z.object({ id: z.uuid(), order: z.number().int().min(0).max(100_000) }))
    .min(1)
    .max(500),
});

export const deleteCategoryQuerySchema = z.object({
  // Move this category's content to another category before deleting.
  reassignTo: z.uuid().optional(),
  force: z.stringbool().default(false),
});

export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
export type CreateCategoryBody = z.infer<typeof createCategoryBodySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategoryBodySchema>;
export type ReorderCategoriesBody = z.infer<typeof reorderCategoriesBodySchema>;
export type CategoryIdParams = z.infer<typeof categoryIdParamsSchema>;
export type DeleteCategoryQuery = z.infer<typeof deleteCategoryQuerySchema>;
