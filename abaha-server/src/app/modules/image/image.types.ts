import type { ImageCategory } from "../../../generated/prisma/enums.js";

export interface ImageResponse {
  id: string;
  category: ImageCategory;
  /** Relative to cdn-all-images/; this is what the database stores. */
  path: string;
  /** Absolute public URL built from BACKEND_URL. */
  url: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedById: string | null;
  createdAt: Date;
}
