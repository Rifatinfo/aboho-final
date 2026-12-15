import type { Image } from "../../../generated/prisma/client.js";
import { toPublicImageUrl } from "../../utils/image-storage.js";

/** The compact image reference embedded in other API responses. */
export interface MediaRef {
  id: string;
  url: string;
  alt: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
}

type MediaRefSource = Pick<Image, "id" | "path" | "alt" | "caption" | "width" | "height">;

export const mediaRefSelect = { id: true, path: true, alt: true, caption: true, width: true, height: true } as const;

export function toMediaRef(image: MediaRefSource | null | undefined): MediaRef | null {
  if (!image) return null;
  return {
    id: image.id,
    url: toPublicImageUrl(image.path),
    alt: image.alt,
    caption: image.caption,
    width: image.width,
    height: image.height,
  };
}

export interface MediaItem extends MediaRef {
  category: Image["category"];
  path: string;
  title: string | null;
  folder: string | null;
  originalName: string;
  mimeType: string;
  size: number;
  sourceUrl: string | null;
  uploadedBy: { id: string; name: string } | null;
  usageCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export function toMediaItem(image: Image & { uploadedBy?: { id: string; name: string } | null }, usageCount?: number): MediaItem {
  return {
    ...toMediaRef(image)!,
    category: image.category,
    path: image.path,
    title: image.title,
    folder: image.folder,
    originalName: image.originalName,
    mimeType: image.mimeType,
    size: image.size,
    sourceUrl: image.sourceUrl,
    uploadedBy: image.uploadedBy ?? null,
    ...(usageCount !== undefined && { usageCount }),
    createdAt: image.createdAt,
    updatedAt: image.updatedAt,
  };
}
