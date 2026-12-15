import { z } from "zod";
import { ImageCategory } from "../../../generated/prisma/enums.js";
import { paginationQuerySchema } from "../../utils/pagination.js";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const mediaIdParamsSchema = z.object({ id: z.uuid("Invalid media id") });

export const listMediaQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  search: z.string().trim().min(1).max(200).optional(),
  category: z.enum(ImageCategory).optional(),
  folder: z.string().trim().max(120).optional(),
  type: z.enum(["jpeg", "png", "webp", "gif", "avif"]).optional(),
  unused: z.stringbool().optional(),
  sortBy: z.enum(["createdAt", "size", "originalName"]).default("createdAt"),
});

// Multipart text fields arrive as strings.
export const uploadMediaBodySchema = z.object({
  category: z.enum(ImageCategory).default(ImageCategory.GENERAL),
  folder: optionalText(120),
  alt: optionalText(500),
  title: optionalText(255),
  caption: optionalText(1000),
});

export const updateMediaBodySchema = z.object({
  title: optionalText(255),
  alt: optionalText(500),
  caption: optionalText(1000),
  folder: optionalText(120),
  category: z.enum(ImageCategory).optional(),
});

export const deleteMediaQuerySchema = z.object({ force: z.stringbool().default(false) });

export const bulkDeleteBodySchema = z.object({
  ids: z.array(z.uuid()).min(1).max(100),
  force: z.boolean().default(false),
});

export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
export type UploadMediaBody = z.infer<typeof uploadMediaBodySchema>;
export type UpdateMediaBody = z.infer<typeof updateMediaBodySchema>;
export type MediaIdParams = z.infer<typeof mediaIdParamsSchema>;
export type BulkDeleteBody = z.infer<typeof bulkDeleteBodySchema>;
