import type { Image, Prisma } from "../../../generated/prisma/client.js";
import { type ImageCategory, Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import type { AuthUser } from "../../types/auth.types.js";
import { deleteStoredImages, storeImages, toPublicImageUrl } from "../../utils/image-storage.js";
import { buildPaginationMeta, getPaginationArgs, type Paginated } from "../../utils/pagination.js";
import type { ImageResponse } from "./image.types.js";
import type { ListImagesQuery } from "./image.validation.js";

const toImageResponse = (image: Image): ImageResponse => ({ ...image, url: toPublicImageUrl(image.path) });

/** Admins see every image; other users only see their own uploads. */
const visibleTo = (requester: AuthUser): Prisma.ImageWhereInput =>
  requester.role === Role.ADMIN ? {} : { uploadedById: requester.id };

/**
 * Writes the files to cdn-all-images/<category>/ and records their metadata.
 * If the database insert fails, the written files are removed again so disk
 * and database never drift apart.
 */
async function uploadImages(
  files: Express.Multer.File[],
  category: ImageCategory,
  uploaderId: string,
): Promise<ImageResponse[]> {
  if (files.length === 0) throw AppError.badRequest('Attach at least one image in the "images" field');

  const stored = await storeImages(files, category);
  try {
    const images = await prisma.image.createManyAndReturn({
      data: stored.map((image) => ({ ...image, category, uploadedById: uploaderId })),
    });
    return images.map(toImageResponse);
  } catch (error) {
    await deleteStoredImages(stored.map((image) => image.path));
    throw error;
  }
}

async function listImages(query: ListImagesQuery, requester: AuthUser): Promise<Paginated<ImageResponse>> {
  const where: Prisma.ImageWhereInput = { ...visibleTo(requester), ...(query.category && { category: query.category }) };

  const [images, total] = await prisma.$transaction([
    prisma.image.findMany({ where, orderBy: { createdAt: query.sortOrder }, ...getPaginationArgs(query) }),
    prisma.image.count({ where }),
  ]);
  return { items: images.map(toImageResponse), meta: buildPaginationMeta(total, query) };
}

async function getImage(id: string, requester: AuthUser): Promise<ImageResponse> {
  const image = await prisma.image.findFirst({ where: { id, ...visibleTo(requester) } });
  if (!image) throw AppError.notFound("Image not found");
  return toImageResponse(image);
}

/**
 * Removes the database row first, then the file. If unlinking fails the file is
 * an orphan on disk (logged), which is safer than a row pointing at nothing.
 */
async function deleteImage(id: string, requester: AuthUser): Promise<void> {
  const image = await prisma.image.findFirst({ where: { id, ...visibleTo(requester) }, select: { id: true, path: true } });
  if (!image) throw AppError.notFound("Image not found");

  await prisma.image.delete({ where: { id: image.id } });
  await deleteStoredImages([image.path]);
}

export const imageService = { uploadImages, listImages, getImage, deleteImage };
