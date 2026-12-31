import multer from "multer";
import { HttpStatus } from "../constants/http-status.js";
import {
  ALLOWED_IMAGE_TYPES,
  AUDIO_UPLOAD_MIMES,
  MAX_AUDIO_SIZE_BYTES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_REQUEST,
  MAX_INTERACTIVE_UPLOAD_BYTES,
} from "../constants/upload.constants.js";
import { AppError } from "../errors/app-error.js";

/**
 * Files are buffered in memory (bounded by the size and count limits) so their
 * magic bytes can be verified before anything touches the disk. Writing to
 * cdn-all-images/ happens in utils/image-storage.ts.
 */
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_IMAGES_PER_REQUEST,
    fields: 10,
    parts: MAX_IMAGES_PER_REQUEST + 10,
  },
  // Cheap early rejection based on the declared type; the real check is the
  // magic-byte sniffing in storeImages().
  fileFilter: (_req, file, callback) => {
    if (file.mimetype in ALLOWED_IMAGE_TYPES) return callback(null, true);
    callback(new AppError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only JPEG, PNG, WebP, GIF and AVIF images are allowed"));
  },
});

export const uploadImages = (field = "images") => imageUpload.array(field, MAX_IMAGES_PER_REQUEST);

export const uploadSingleImage = (field: string) => imageUpload.single(field);

/** One audio file, buffered so its format can be verified before it is written (utils/audio-storage.ts). */
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_SIZE_BYTES, files: 1, fields: 5, parts: 6 },
  fileFilter: (_req, file, callback) => {
    if (AUDIO_UPLOAD_MIMES.has(file.mimetype)) return callback(null, true);
    callback(new AppError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only MP3, M4A, AAC, OGG, WAV, WebM and FLAC audio is allowed"));
  },
});

export const uploadSingleAudio = (field = "audio") => audioUpload.single(field);

/** An article's animation package (.js or .zip); checked and unpacked by utils/interactive-storage.ts. */
const interactiveUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_INTERACTIVE_UPLOAD_BYTES, files: 1, fields: 5, parts: 6 },
});

export const uploadSingleInteractive = (field = "file") => interactiveUpload.single(field);
