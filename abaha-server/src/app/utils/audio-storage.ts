import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { CDN_ROOT } from "../config/paths.js";
import { HttpStatus } from "../constants/http-status.js";
import { ALLOWED_AUDIO_TYPES, AUDIO_FOLDER, type AllowedAudioMime } from "../constants/upload.constants.js";
import { AppError } from "../errors/app-error.js";
import { resolveCdnPath, toPublicImageUrl } from "./image-storage.js";

export interface StoredAudio {
  path: string;
  url: string;
  originalName: string;
  mimeType: AllowedAudioMime;
  size: number;
}

const ascii = (buffer: Buffer, start: number, end: number) => buffer.subarray(start, end).toString("latin1");

/** MP4 brands that hold audio (an MP4 video also plays as audio, so its brands are accepted too). */
const MP4_BRANDS = new Set(["M4A ", "M4B ", "M4P ", "mp41", "mp42", "isom", "iso2", "iso5", "iso6", "dash", "3gp4", "3gp5", "3g2a", "f4a ", "f4v "]);

/**
 * Detects the audio format from the file's first bytes. The declared MIME type
 * and filename are never trusted.
 */
export function detectAudioMime(buffer: Buffer): AllowedAudioMime | null {
  if (buffer.length < 12) return null;
  if (ascii(buffer, 0, 3) === "ID3") return "audio/mpeg"; // MP3 with ID3 tags
  if (ascii(buffer, 4, 8) === "ftyp" && MP4_BRANDS.has(ascii(buffer, 8, 12))) return "audio/mp4";
  if (ascii(buffer, 0, 4) === "OggS") return "audio/ogg";
  if (ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WAVE") return "audio/wav";
  if (ascii(buffer, 0, 4) === "fLaC") return "audio/flac";
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return "audio/webm";
  if (buffer[0] === 0xff && (buffer[1]! & 0xe0) === 0xe0) {
    // Frame sync: layer bits 00 mean an ADTS AAC stream, anything else is MPEG audio (MP3).
    return (buffer[1]! & 0x06) === 0 ? "audio/aac" : "audio/mpeg";
  }
  return null;
}

const sanitizeOriginalName = (name: string) =>
  path.basename(name).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || "audio";

/** Writes one audio file to cdn-all-images/audio/ under a random name. */
export async function storeAudio(file: Express.Multer.File): Promise<StoredAudio> {
  const mimeType = detectAudioMime(file.buffer);
  if (!mimeType) {
    throw new AppError(
      HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      `"${sanitizeOriginalName(file.originalname)}" is not a supported audio file (MP3, M4A, AAC, OGG, WAV, WebM or FLAC)`,
    );
  }
  const relativePath = `${AUDIO_FOLDER}/${randomUUID()}.${ALLOWED_AUDIO_TYPES[mimeType]}`;
  await mkdir(path.join(CDN_ROOT, AUDIO_FOLDER), { recursive: true });
  // "wx" fails instead of overwriting if the name somehow already exists.
  await writeFile(resolveCdnPath(relativePath), file.buffer, { flag: "wx" });
  return {
    path: relativePath,
    url: toPublicImageUrl(relativePath),
    originalName: sanitizeOriginalName(file.originalname),
    mimeType,
    size: file.size,
  };
}
