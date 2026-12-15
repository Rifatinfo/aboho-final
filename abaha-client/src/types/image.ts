import type { PaginationParams } from "./api";

export const IMAGE_CATEGORIES = ["GENERAL", "BANNER", "PRODUCT", "USER"] as const;
export type ImageCategory = (typeof IMAGE_CATEGORIES)[number];

export interface UploadedImage {
  id: string;
  category: ImageCategory;
  /** Relative to cdn-all-images/, as stored in the database. */
  path: string;
  /** Absolute URL served by the API. */
  url: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedById: string | null;
  createdAt: string;
}

export interface ListImagesParams extends PaginationParams {
  category?: ImageCategory;
}
