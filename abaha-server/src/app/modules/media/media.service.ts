import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "../../../generated/prisma/client.js";
import { CDN_ROOT } from "../../config/paths.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import { ALLOWED_IMAGE_TYPES, IMAGE_CATEGORY_FOLDERS } from "../../constants/upload.constants.js";
import { AppError } from "../../errors/app-error.js";
import { readImageDimensions } from "../../utils/image-dimensions.js";
import { deleteStoredImages, detectImageMime, resolveCdnPath, storeImages } from "../../utils/image-storage.js";
import { buildPaginationMeta, getPaginationArgs, type Paginated } from "../../utils/pagination.js";
import { toMediaItem, type MediaItem } from "./media.mapper.js";
import type { ListMediaQuery, UpdateMediaBody, UploadMediaBody } from "./media.validation.js";

const UUID_RE = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * Every id mentioned inside JSON columns that can hold media references
 * (content bodies, type-specific data, SEO blocks, settings). Intersected with
 * image ids this tells which images are referenced from JSON.
 */
async function idsReferencedFromJson(): Promise<Set<string>> {
  const rows = await prisma.$queryRawUnsafe<{ id: string }[]>(`
    SELECT DISTINCT m[1] AS id FROM (
      SELECT regexp_matches(coalesce(body::text, '') || data::text || coalesce(seo::text, ''), '${UUID_RE}', 'g') AS m FROM contents
      UNION ALL SELECT regexp_matches(coalesce(seo::text, ''), '${UUID_RE}', 'g') FROM categories
      UNION ALL SELECT regexp_matches(coalesce(seo::text, ''), '${UUID_RE}', 'g') FROM pages
      UNION ALL SELECT regexp_matches(value::text, '${UUID_RE}', 'g') FROM settings
    ) refs`);
  return new Set(rows.map((r) => r.id));
}

/** Images with no relational reference at all (JSON references checked separately). */
const NO_RELATION_REFS: Prisma.ImageWhereInput = {
  contentThumbnails: { none: {} },
  contentFeatured: { none: {} },
  contentGallery: { none: {} },
  authorAvatars: { none: {} },
  avatarOf: null,
};

export interface MediaUsage {
  kind: "content" | "gallery" | "author" | "user" | "category" | "page" | "setting";
  id: string;
  label: string;
  field: string;
}

async function getUsage(imageId: string): Promise<MediaUsage[]> {
  const like = `%${imageId}%`;
  const [image, jsonContents, categories, pages, settings] = await Promise.all([
    prisma.image.findUnique({
      where: { id: imageId },
      select: {
        contentThumbnails: { select: { id: true, title: true } },
        contentFeatured: { select: { id: true, title: true } },
        contentGallery: { select: { content: { select: { id: true, title: true } } } },
        authorAvatars: { select: { id: true, name: true } },
        avatarOf: { select: { id: true, name: true } },
      },
    }),
    prisma.$queryRaw<{ id: string; title: string }[]>`
      SELECT id, title FROM contents
      WHERE coalesce(body::text, '') LIKE ${like} OR data::text LIKE ${like} OR coalesce(seo::text, '') LIKE ${like}`,
    prisma.$queryRaw<{ id: string; name: string }[]>`SELECT id, name FROM categories WHERE coalesce(seo::text, '') LIKE ${like}`,
    prisma.$queryRaw<{ id: string; title: string }[]>`SELECT id, title FROM pages WHERE coalesce(seo::text, '') LIKE ${like}`,
    prisma.$queryRaw<{ key: string }[]>`SELECT key FROM settings WHERE value::text LIKE ${like}`,
  ]);
  if (!image) throw AppError.notFound("Media not found");

  return [
    ...image.contentThumbnails.map((c) => ({ kind: "content" as const, id: c.id, label: c.title, field: "thumbnail" })),
    ...image.contentFeatured.map((c) => ({ kind: "content" as const, id: c.id, label: c.title, field: "featured image" })),
    ...image.contentGallery.map((g) => ({ kind: "gallery" as const, id: g.content.id, label: g.content.title, field: "gallery" })),
    ...jsonContents.map((c) => ({ kind: "content" as const, id: c.id, label: c.title, field: "body / fields / SEO" })),
    ...image.authorAvatars.map((a) => ({ kind: "author" as const, id: a.id, label: a.name, field: "avatar" })),
    ...(image.avatarOf ? [{ kind: "user" as const, id: image.avatarOf.id, label: image.avatarOf.name, field: "avatar" }] : []),
    ...categories.map((c) => ({ kind: "category" as const, id: c.id, label: c.name, field: "SEO image" })),
    ...pages.map((p) => ({ kind: "page" as const, id: p.id, label: p.title, field: "SEO image" })),
    ...settings.map((s) => ({ kind: "setting" as const, id: s.key, label: s.key, field: "setting" })),
  ];
}

async function usageCounts(ids: string[], jsonRefs: Set<string>): Promise<Map<string, number>> {
  const rows = await prisma.image.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      avatarOf: { select: { id: true } },
      _count: { select: { contentThumbnails: true, contentFeatured: true, contentGallery: true, authorAvatars: true } },
    },
  });
  return new Map(
    rows.map((r) => [
      r.id,
      r._count.contentThumbnails +
        r._count.contentFeatured +
        r._count.contentGallery +
        r._count.authorAvatars +
        (r.avatarOf ? 1 : 0) +
        (jsonRefs.has(r.id) ? 1 : 0),
    ]),
  );
}

/** `uploadedById` narrows the library to one person's uploads (the writer portal). */
async function listMedia(query: ListMediaQuery, uploadedById?: string): Promise<Paginated<MediaItem>> {
  const jsonRefs = await idsReferencedFromJson();
  const where: Prisma.ImageWhereInput = {
    ...(uploadedById && { uploadedById }),
    ...(query.category && { category: query.category }),
    ...(query.folder !== undefined && { folder: query.folder === "" ? null : query.folder }),
    ...(query.type && { mimeType: `image/${query.type}` }),
    ...(query.search && {
      OR: [
        { originalName: { contains: query.search, mode: "insensitive" } },
        { title: { contains: query.search, mode: "insensitive" } },
        { alt: { contains: query.search, mode: "insensitive" } },
        { caption: { contains: query.search, mode: "insensitive" } },
      ],
    }),
    ...(query.unused && { AND: [NO_RELATION_REFS, { id: { notIn: [...jsonRefs] } }] }),
  };

  const [images, total] = await prisma.$transaction([
    prisma.image.findMany({
      where,
      include: { uploadedBy: { select: { id: true, name: true } } },
      orderBy: { [query.sortBy]: query.sortOrder },
      ...getPaginationArgs(query),
    }),
    prisma.image.count({ where }),
  ]);
  const counts = await usageCounts(
    images.map((i) => i.id),
    jsonRefs,
  );
  return { items: images.map((i) => toMediaItem(i, counts.get(i.id) ?? 0)), meta: buildPaginationMeta(total, query) };
}

async function listFolders(uploadedById?: string): Promise<{ folder: string; count: number }[]> {
  const rows = await prisma.image.groupBy({
    by: ["folder"],
    where: { folder: { not: null }, ...(uploadedById && { uploadedById }) },
    _count: { _all: true },
    orderBy: { folder: "asc" },
  });
  return rows.map((r) => ({ folder: r.folder!, count: r._count._all }));
}

async function getMedia(id: string): Promise<MediaItem & { usage: MediaUsage[] }> {
  const image = await prisma.image.findUnique({ where: { id }, include: { uploadedBy: { select: { id: true, name: true } } } });
  if (!image) throw AppError.notFound("Media not found");
  const usage = await getUsage(id);
  return { ...toMediaItem(image, usage.length), usage };
}

/** Stores the files and records them with their dimensions and metadata. */
async function uploadMedia(files: Express.Multer.File[], body: UploadMediaBody, uploaderId: string): Promise<MediaItem[]> {
  if (files.length === 0) throw AppError.badRequest('Attach at least one image in the "images" field');

  const dimensions = files.map((file) => {
    const mime = detectImageMime(file.buffer);
    return mime ? readImageDimensions(file.buffer, mime) : null;
  });
  const stored = await storeImages(files, body.category);
  try {
    const images = await prisma.$transaction(
      stored.map((image, index) =>
        prisma.image.create({
          data: {
            ...image,
            category: body.category,
            folder: body.folder ?? null,
            alt: body.alt ?? null,
            title: body.title ?? null,
            caption: body.caption ?? null,
            width: dimensions[index]?.width ?? null,
            height: dimensions[index]?.height ?? null,
            uploadedById: uploaderId,
          },
          include: { uploadedBy: { select: { id: true, name: true } } },
        }),
      ),
    );
    return images.map((i) => toMediaItem(i, 0));
  } catch (error) {
    await deleteStoredImages(stored.map((image) => image.path));
    throw error;
  }
}

async function updateMedia(id: string, body: UpdateMediaBody): Promise<MediaItem> {
  const image = await prisma.image.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.alt !== undefined && { alt: body.alt }),
      ...(body.caption !== undefined && { caption: body.caption }),
      ...(body.folder !== undefined && { folder: body.folder }),
      ...(body.category && { category: body.category }),
    },
    include: { uploadedBy: { select: { id: true, name: true } } },
  });
  return toMediaItem(image);
}

/**
 * Swaps the file behind a media item. Every reference uses the id, so all
 * content showing this image shows the new file. The new file gets a new
 * path (uploads are served with immutable caching), the old file is removed.
 */
async function replaceMedia(id: string, file: Express.Multer.File): Promise<MediaItem> {
  const current = await prisma.image.findUnique({ where: { id } });
  if (!current) throw AppError.notFound("Media not found");

  const mime = detectImageMime(file.buffer);
  if (!mime) {
    throw new AppError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "The file is not a supported image (JPEG, PNG, WebP, GIF or AVIF)");
  }
  const folder = IMAGE_CATEGORY_FOLDERS[current.category];
  const relativePath = `${folder}/${randomUUID()}.${ALLOWED_IMAGE_TYPES[mime]}`;
  await mkdir(path.join(CDN_ROOT, folder), { recursive: true });
  await writeFile(resolveCdnPath(relativePath), file.buffer, { flag: "wx" });

  const dims = readImageDimensions(file.buffer, mime);
  try {
    const updated = await prisma.image.update({
      where: { id },
      data: {
        path: relativePath,
        mimeType: mime,
        size: file.size,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
        originalName: path.basename(file.originalname).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || "image",
      },
      include: { uploadedBy: { select: { id: true, name: true } } },
    });
    await deleteStoredImages([current.path]);
    return toMediaItem(updated);
  } catch (error) {
    await deleteStoredImages([relativePath]);
    throw error;
  }
}

/**
 * Deletes an image. Refuses (409) while it is still used unless `force` is set.
 * With `ownerId`, only that person's own uploads can be deleted (people without
 * the media.delete permission, and writers). `canForce: false` drops the
 * "delete anyway" hint for callers that can't force (writers).
 */
async function deleteMedia(id: string, force: boolean, ownerId?: string, canForce = true): Promise<{ path: string; name: string }> {
  const image = await prisma.image.findUnique({ where: { id }, select: { id: true, path: true, originalName: true, uploadedById: true } });
  if (!image) throw AppError.notFound("Media not found");
  if (ownerId && image.uploadedById !== ownerId) throw AppError.forbidden("You can only delete images you uploaded");
  if (!force) {
    const usage = await getUsage(id);
    if (usage.length > 0) {
      throw new AppError(
        HttpStatus.CONFLICT,
        `This image is used in ${usage.length} place${usage.length === 1 ? "" : "s"}. Remove it there first${canForce ? ", or delete anyway" : ""}.`,
        usage.slice(0, 20).map((u) => ({ path: u.kind, message: `${u.label} (${u.field})` })),
      );
    }
  }
  await prisma.image.delete({ where: { id } });
  await deleteStoredImages([image.path]);
  return { path: image.path, name: image.originalName };
}

async function bulkDelete(ids: string[], force: boolean, ownerId?: string): Promise<{ deleted: string[]; skipped: { id: string; reason: string }[] }> {
  const deleted: string[] = [];
  const skipped: { id: string; reason: string }[] = [];
  for (const id of ids) {
    try {
      await deleteMedia(id, force, ownerId);
      deleted.push(id);
    } catch (error) {
      skipped.push({ id, reason: error instanceof Error ? error.message : "Failed" });
    }
  }
  return { deleted, skipped };
}

async function stats() {
  const [total, size, jsonRefs] = await Promise.all([
    prisma.image.count(),
    prisma.image.aggregate({ _sum: { size: true } }),
    idsReferencedFromJson(),
  ]);
  const unused = await prisma.image.count({ where: { AND: [NO_RELATION_REFS, { id: { notIn: [...jsonRefs] } }] } });
  return { total, totalSize: size._sum.size ?? 0, unused };
}

export const mediaService = {
  listMedia,
  listFolders,
  getMedia,
  getUsage,
  uploadMedia,
  updateMedia,
  replaceMedia,
  deleteMedia,
  bulkDelete,
  stats,
};
