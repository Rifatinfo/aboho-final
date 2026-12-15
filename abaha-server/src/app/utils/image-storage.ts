import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ImageCategory } from "../../generated/prisma/enums.js";
import { envVars } from "../config/env.js";
import { logger } from "../config/logger.js";
import { CDN_ROOT } from "../config/paths.js";
import { HttpStatus } from "../constants/http-status.js";
import {
  ALLOWED_IMAGE_TYPES,
  AUDIO_FOLDER,
  IMAGE_CATEGORY_FOLDERS,
  UPLOADS_ROUTE,
  type AllowedImageMime,
} from "../constants/upload.constants.js";
import { AppError } from "../errors/app-error.js";

export interface StoredImage {
  /** Path relative to cdn-all-images/, always with forward slashes. */
  path: string;
  originalName: string;
  mimeType: AllowedImageMime;
  size: number;
}

const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
  bytes.every((byte, index) => buffer[offset + index] === byte);

const ascii = (buffer: Buffer, start: number, end: number) => buffer.toString("latin1", start, end);

/**
 * Detects the real image format from the file's magic bytes. The client's
 * Content-Type header and filename are never trusted.
 */
export function detectImageMime(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) return null;
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (ascii(buffer, 0, 6) === "GIF87a" || ascii(buffer, 0, 6) === "GIF89a") return "image/gif";
  if (ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP") return "image/webp";
  if (ascii(buffer, 4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(buffer, 8, 12))) return "image/avif";
  return null;
}

/**
 * Resolves a stored relative path inside CDN_ROOT and rejects anything that
 * would escape it (e.g. "../../etc/passwd" or absolute paths).
 */
export function resolveCdnPath(relativePath: string): string {
  const absolute = path.resolve(CDN_ROOT, relativePath);
  if (!absolute.startsWith(CDN_ROOT + path.sep)) {
    throw AppError.badRequest("Invalid image path");
  }
  return absolute;
}

/** Public URL for a stored image, e.g. http://localhost:5000/uploads/banners/<uuid>.webp */
export const toPublicImageUrl = (relativePath: string) => `${envVars.BACKEND_URL}${UPLOADS_ROUTE}/${relativePath}`;

/** Strips control characters and directory parts from the client filename (stored as metadata only). */
const sanitizeOriginalName = (name: string) =>
  path.basename(name).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || "image";

/** Creates cdn-all-images/ and its category sub-folders. Called once at startup. */
export async function ensureCdnDirectories() {
  await Promise.all(
    [...Object.values(IMAGE_CATEGORY_FOLDERS), AUDIO_FOLDER].map((folder) => mkdir(path.join(CDN_ROOT, folder), { recursive: true })),
  );
}

/** Deletes stored files. Missing files are ignored; other failures are logged, never thrown. */
export async function deleteStoredImages(relativePaths: string[]) {
  await Promise.all(
    relativePaths.map(async (relativePath) => {
      try {
        await unlink(resolveCdnPath(relativePath));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          logger.error({ err: error, path: relativePath }, "Failed to delete stored image");
        }
      }
    }),
  );
}

/**
 * Validates every file, then writes them all to cdn-all-images/<category>/ with
 * a random UUID filename. All-or-nothing: if any write fails, the files already
 * written are removed.
 */
export async function storeImages(files: Express.Multer.File[], category: ImageCategory): Promise<StoredImage[]> {
  const folder = IMAGE_CATEGORY_FOLDERS[category];

  const prepared = files.map((file) => {
    const mimeType = detectImageMime(file.buffer);
    if (!mimeType) {
      throw new AppError(
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        `"${sanitizeOriginalName(file.originalname)}" is not a supported image (JPEG, PNG, WebP, GIF or AVIF)`,
      );
    }
    const relativePath = `${folder}/${randomUUID()}.${ALLOWED_IMAGE_TYPES[mimeType]}`;
    return {
      file,
      absolutePath: resolveCdnPath(relativePath),
      stored: { path: relativePath, originalName: sanitizeOriginalName(file.originalname), mimeType, size: file.size },
    };
  });

  // Recreate the category folder if it was removed while the server was running.
  await mkdir(path.join(CDN_ROOT, folder), { recursive: true });

  const written: string[] = [];
  try {
    for (const { file, absolutePath, stored } of prepared) {
      // "wx" fails instead of overwriting if the name somehow already exists.
      await writeFile(absolutePath, file.buffer, { flag: "wx" });
      written.push(stored.path);
    }
  } catch (error) {
    await deleteStoredImages(written);
    throw error;
  }

  return prepared.map(({ stored }) => stored);
}
