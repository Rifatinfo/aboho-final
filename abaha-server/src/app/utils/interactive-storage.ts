import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Script } from "node:vm";
import { crc32, inflateRawSync } from "node:zlib";
import { z } from "zod";
import { envVars } from "../config/env.js";
import {
  INTERACTIVE_FOLDER,
  MAX_INTERACTIVE_FILES,
  MAX_INTERACTIVE_UNPACKED_BYTES,
  UPLOADS_ROUTE,
} from "../constants/upload.constants.js";
import { AppError } from "../errors/app-error.js";
import { resolveCdnPath } from "./image-storage.js";

/**
 * Custom animations for single articles. An administrator uploads one .js file
 * or a .zip (script plus styles, images, fonts, data); it is unpacked into its
 * own folder, cdn-all-images/interactive/<uuid>/, next to a manifest written
 * here. Content items refer to a package by id only, so paths never come from
 * the client. Every upload gets a new folder: files can be cached forever.
 */

const EXTENSIONS = new Set(
  ("js mjs css json geojson topojson csv txt png jpg jpeg webp gif avif svg woff woff2 ttf otf mp3 m4a ogg wav mp4 webm glb gltf bin wasm").split(" "),
);
/** Names a script is expected to have when a .zip holds several. */
const ENTRY_NAMES = ["index.js", "main.js", "index.mjs", "main.mjs", "script.js", "app.js"];
const SEGMENT = /^[\p{L}\p{M}\p{N}_@(+][\p{L}\p{M}\p{N}_@()+., -]*$/u;
const MANIFEST = "manifest.json";

const manifestSchema = z.object({
  packageId: z.uuid(),
  name: z.string(),
  entry: z.string(),
  styles: z.array(z.string()),
  files: z.number(),
  size: z.number(),
  uploadedAt: z.string(),
});
export type InteractivePackage = z.infer<typeof manifestSchema>;

const storedSchema = manifestSchema.extend({ enabled: z.boolean() });
/** What a content item keeps. */
export type StoredInteractive = z.infer<typeof storedSchema>;

export function storedInteractive(value: unknown): StoredInteractive | null {
  const parsed = storedSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

// ─── Reading a .zip ──────────────────────────────────────────────────────────

interface PackageFile {
  path: string;
  data: Buffer;
}

const invalidZip = () => AppError.badRequest("This .zip file could not be read. Create it again and retry.");

/** A usable relative path, or null for files that aren't part of the animation (README, HTML mock-ups, OS files). */
function usablePath(raw: string): string | null {
  const name = raw.replace(/\\/g, "/");
  if (name.endsWith("/")) return null;
  const segments = name.split("/");
  if (segments.some((s) => s === "__MACOSX" || s.startsWith("."))) return null;
  if (name.length > 180 || segments.length > 8 || segments.some((s) => !SEGMENT.test(s) || /[. ]$/.test(s))) return null;
  const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  return extension && EXTENSIONS.has(extension) && !/^readme/i.test(segments.at(-1)!) ? name : null;
}

/** Minimal .zip reader (stored and deflated entries), with limits on count and unpacked size. */
function readZip(zip: Buffer): PackageFile[] {
  let end = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 22 - 0xffff); i -= 1) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw invalidZip();
  const count = zip.readUInt16LE(end + 10);
  let cursor = zip.readUInt32LE(end + 16);
  let budget = MAX_INTERACTIVE_UNPACKED_BYTES;
  const files: PackageFile[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < count; i += 1) {
    if (zip.readUInt32LE(cursor) !== 0x02014b50) throw invalidZip();
    const flags = zip.readUInt16LE(cursor + 8);
    const method = zip.readUInt16LE(cursor + 10);
    const checksum = zip.readUInt32LE(cursor + 16);
    const packedSize = zip.readUInt32LE(cursor + 20);
    const nameLength = zip.readUInt16LE(cursor + 28);
    const local = zip.readUInt32LE(cursor + 42);
    const name = usablePath(zip.toString("utf8", cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength + zip.readUInt16LE(cursor + 30) + zip.readUInt16LE(cursor + 32);
    if (!name) continue;
    if (flags & 1) throw AppError.badRequest("This .zip file has a password. Upload one without a password.");
    if (method !== 0 && method !== 8) throw invalidZip();
    // Two names that differ only in case would overwrite each other on some disks.
    if (seen.has(name.toLowerCase())) throw invalidZip();
    seen.add(name.toLowerCase());
    if (seen.size > MAX_INTERACTIVE_FILES) throw AppError.badRequest(`A package can have at most ${MAX_INTERACTIVE_FILES} files`);
    if (zip.readUInt32LE(local) !== 0x04034b50) throw invalidZip();
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const packed = zip.subarray(start, start + packedSize);
    if (packed.length !== packedSize) throw invalidZip();
    let data: Buffer;
    try {
      data = method === 0 ? packed : inflateRawSync(packed, { maxOutputLength: Math.max(1, budget) });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ERR_BUFFER_TOO_LARGE") throw tooLarge();
      throw invalidZip();
    }
    budget -= data.length;
    if (budget < 0) throw tooLarge();
    if (crc32(data) !== checksum) throw invalidZip();
    files.push({ path: name, data });
  }
  return files;
}

const tooLarge = () => AppError.badRequest(`The files in this .zip are larger than ${MAX_INTERACTIVE_UNPACKED_BYTES / 1024 / 1024} MB together`);

/** Drops the folder everything sits in, when there is one (zipping a folder adds it). */
function withoutCommonFolder(files: PackageFile[]): PackageFile[] {
  let out = files;
  for (;;) {
    const folder = out[0]?.path.split("/")[0];
    if (!folder || !out.every((f) => f.path.startsWith(`${folder}/`))) return out;
    out = out.map((f) => ({ ...f, path: f.path.slice(folder.length + 1) }));
  }
}

// ─── Storing ─────────────────────────────────────────────────────────────────

const isScript = (file: string) => /\.m?js$/i.test(file);
const depth = (file: string) => file.split("/").length;

function findEntry(files: PackageFile[]): string {
  const scripts = files.map((f) => f.path).filter(isScript);
  if (!scripts.length) throw AppError.badRequest("No .js file found. The animation needs one script file.");
  if (scripts.length === 1) return scripts[0]!;
  const named = ENTRY_NAMES.flatMap((name) => scripts.filter((s) => path.posix.basename(s).toLowerCase() === name)).sort((a, b) => depth(a) - depth(b));
  if (named[0]) return named[0];
  throw AppError.badRequest("This .zip has several .js files. Name the one to start with index.js.");
}

/** Compiles (never runs) the script, so a broken file is reported now instead of failing silently on the site. */
function assertParses(file: PackageFile) {
  if (file.path.toLowerCase().endsWith(".mjs")) return;
  try {
    new Script(file.data.toString("utf8"), { filename: file.path });
  } catch (error) {
    throw AppError.badRequest(`${path.posix.basename(file.path)} has an error and would not run: ${error instanceof Error ? error.message : "syntax error"}`);
  }
}

export async function storeInteractivePackage(upload: Express.Multer.File): Promise<InteractivePackage> {
  // Multer reads multipart file names as latin1.
  const name = path.basename(Buffer.from(upload.originalname, "latin1").toString("utf8")).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 200) || "animation";
  const isZip = upload.buffer.length > 22 && upload.buffer.readUInt32LE(0) === 0x04034b50;
  let files: PackageFile[];
  if (isZip) {
    try {
      files = withoutCommonFolder(readZip(upload.buffer));
    } catch (error) {
      // Offsets in a damaged file can point outside it.
      throw error instanceof RangeError ? invalidZip() : error;
    }
  } else if (/\.m?js$/i.test(name)) files = [{ path: /\.mjs$/i.test(name) ? "index.mjs" : "index.js", data: upload.buffer }];
  else throw AppError.badRequest("Upload a .js or .zip file");
  // The manifest's own name is reserved.
  if (files.some((f) => f.path.toLowerCase() === MANIFEST)) throw AppError.badRequest(`Rename ${MANIFEST} in the .zip; that name is reserved`);

  const entry = findEntry(files);
  assertParses(files.find((f) => f.path === entry)!);

  const packageId = randomUUID();
  const manifest: InteractivePackage = {
    packageId,
    name,
    entry,
    styles: files.map((f) => f.path).filter((f) => f.toLowerCase().endsWith(".css")).slice(0, 20),
    files: files.length,
    size: files.reduce((sum, f) => sum + f.data.length, 0),
    uploadedAt: new Date().toISOString(),
  };
  const folder = resolveCdnPath(`${INTERACTIVE_FOLDER}/${packageId}`);
  try {
    for (const file of files) {
      const target = resolveCdnPath(`${INTERACTIVE_FOLDER}/${packageId}/${file.path}`);
      if (!target.startsWith(folder + path.sep)) throw invalidZip();
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, file.data, { flag: "wx" });
    }
    await writeFile(path.join(folder, MANIFEST), JSON.stringify(manifest), { flag: "wx" });
  } catch (error) {
    await rm(folder, { recursive: true, force: true });
    throw error;
  }
  return manifest;
}

/** The package as it was stored (`packageId` is a validated UUID). */
export async function loadInteractivePackage(packageId: string): Promise<InteractivePackage> {
  try {
    return manifestSchema.parse(JSON.parse(await readFile(resolveCdnPath(`${INTERACTIVE_FOLDER}/${packageId}/${MANIFEST}`), "utf8")));
  } catch {
    throw AppError.badRequest("The animation file no longer exists. Upload it again.");
  }
}

// ─── Public output ───────────────────────────────────────────────────────────

/** Script and style addresses for the article page; null unless the animation is on. */
export function publicInteractive(value: unknown): { src: string; styles: string[] } | null {
  const stored = storedInteractive(value);
  if (!stored?.enabled) return null;
  const url = (file: string) =>
    `${envVars.BACKEND_URL}${UPLOADS_ROUTE}/${INTERACTIVE_FOLDER}/${stored.packageId}/${file.split("/").map(encodeURIComponent).join("/")}`;
  return { src: url(stored.entry), styles: stored.styles.map(url) };
}
