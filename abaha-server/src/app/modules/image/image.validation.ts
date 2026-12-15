import { z } from "zod";
import { ImageCategory } from "../../../generated/prisma/enums.js";
import { paginationQuerySchema } from "../../utils/pagination.js";

export const imageIdParamsSchema = z.object({ id: z.uuid("Invalid image id") });

// Multipart text fields arrive as strings; files are handled by Multer.
export const uploadImagesBodySchema = z.object({
  category: z.enum(ImageCategory).default(ImageCategory.GENERAL),
});

export const listImagesQuerySchema = paginationQuerySchema.extend({
  category: z.enum(ImageCategory).optional(),
});

export type ImageIdParams = z.infer<typeof imageIdParamsSchema>;
export type UploadImagesBody = z.infer<typeof uploadImagesBodySchema>;
export type ListImagesQuery = z.infer<typeof listImagesQuerySchema>;
