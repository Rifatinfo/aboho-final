import { api } from "@/lib/api-client";
import { mediaPath } from "@/lib/media-endpoint";
import type { MediaItem } from "@/types/cms";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const MAX_IMAGE_MB = 5;

export const imageFiles = (files: FileList | File[] | null | undefined) =>
  Array.from(files ?? []).filter((f) => ACCEPTED_IMAGE_TYPES.includes(f.type));

/** Uploads images to the media library (folder "articles") and returns them. */
export async function uploadImages(files: File[], alt?: string): Promise<MediaItem[]> {
  const tooBig = files.find((f) => f.size > MAX_IMAGE_MB * 1024 * 1024);
  if (tooBig) throw new Error(`${tooBig.name} is larger than ${MAX_IMAGE_MB} MB`);
  const form = new FormData();
  files.forEach((file) => form.append("images", file));
  form.append("category", "GENERAL");
  form.append("folder", "articles");
  if (alt?.trim()) form.append("alt", alt.trim());
  const { data } = await api.post<MediaItem[]>(mediaPath(), form);
  return data;
}
