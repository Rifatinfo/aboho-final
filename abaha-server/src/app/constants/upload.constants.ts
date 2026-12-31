import { ImageCategory } from "../../generated/prisma/enums.js";
import { envVars } from "../config/env.js";

/** Sub-folder of cdn-all-images/ per category. */
export const IMAGE_CATEGORY_FOLDERS: Record<ImageCategory, string> = {
  [ImageCategory.USER]: "users",
  [ImageCategory.BANNER]: "banners",
  [ImageCategory.PRODUCT]: "products",
  [ImageCategory.GENERAL]: "general",
};

/**
 * Allowed image formats. The extension is derived from the detected format,
 * never from the client-supplied filename. SVG is excluded on purpose (it can
 * carry scripts).
 */
export const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
} as const;

export type AllowedImageMime = keyof typeof ALLOWED_IMAGE_TYPES;

export const MAX_IMAGE_SIZE_BYTES = Math.floor(envVars.MAX_IMAGE_SIZE_MB * 1024 * 1024);
export const MAX_IMAGES_PER_REQUEST = envVars.MAX_IMAGES_PER_REQUEST;

/**
 * Allowed audio formats (article narration, podcasts). As with images the
 * format is detected from the file's first bytes and decides the extension.
 */
export const ALLOWED_AUDIO_TYPES = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/webm": "webm",
  "audio/flac": "flac",
} as const;

export type AllowedAudioMime = keyof typeof ALLOWED_AUDIO_TYPES;

/** Declared types browsers send for those formats (only used for early rejection). */
export const AUDIO_UPLOAD_MIMES = new Set([
  ...Object.keys(ALLOWED_AUDIO_TYPES),
  "audio/mp3",
  "audio/x-m4a",
  "audio/m4a",
  "audio/x-aac",
  "audio/x-wav",
  "audio/wave",
  "audio/vnd.wave",
  "audio/opus",
  "audio/x-flac",
  "video/mp4",
  "video/webm",
  "application/ogg",
  "application/octet-stream",
]);

export const MAX_AUDIO_SIZE_BYTES = Math.floor(envVars.MAX_AUDIO_SIZE_MB * 1024 * 1024);

/** Sub-folder of cdn-all-images/ for audio files. */
export const AUDIO_FOLDER = "audio";

/** Stored audio paths look like audio/<uuid>.<ext>; anything else is rejected. */
export const AUDIO_PATH_RE = new RegExp(
  `^${AUDIO_FOLDER}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(${[...new Set(Object.values(ALLOWED_AUDIO_TYPES))].join("|")})$`,
);

/** Sub-folder of cdn-all-images/ for articles' custom animation packages. */
export const INTERACTIVE_FOLDER = "interactive";
export const MAX_INTERACTIVE_UPLOAD_BYTES = 20 * 1024 * 1024;
/** Limits on what a .zip may unpack to. */
export const MAX_INTERACTIVE_UNPACKED_BYTES = 40 * 1024 * 1024;
export const MAX_INTERACTIVE_FILES = 200;

/** Public URL prefix that serves cdn-all-images/. */
export const UPLOADS_ROUTE = "/uploads";
