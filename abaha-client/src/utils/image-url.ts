import { env } from "@/lib/env";

/**
 * Builds the public URL for an image stored in cdn-all-images/. The API already
 * returns absolute `url`s; use this when only the stored relative `path` is known.
 */
export function getImageUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${env.imageUrl}/${path.replace(/^\/+/, "")}`;
}
