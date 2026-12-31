import { randomBytes } from "node:crypto";
import type { Prisma } from "../../../generated/prisma/client.js";
import { ContentStatus, EditorialStatus, Role, type ContentType } from "../../../generated/prisma/enums.js";
import { logger } from "../../config/logger.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import type { ErrorDetail } from "../../types/api.types.js";
import type { AuthUser } from "../../types/auth.types.js";
import { logSystemActivity } from "../../utils/activity-log.js";
import { loadInteractivePackage, storedInteractive, type StoredInteractive } from "../../utils/interactive-storage.js";
import { asJson, jsonObject, nullableJson } from "../../utils/json.js";
import { buildPaginationMeta, getPaginationArgs, type Paginated } from "../../utils/pagination.js";
import { roleHasPermission } from "../../utils/permissions.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { uniqueSlug } from "../../utils/slug.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";
import { docImageIds, docReadMinutes, isDocEmpty, resolveDoc, toDoc, type RichDoc } from "./content-doc.js";
import { getContentTypeDef, imageIdsInData, validateContentData } from "./content-types.js";
import {
  contentFullInclude,
  contentSummarySelect,
  imageRefFromPath,
  referencedImageIds,
  toContentSummary,
  toPublicDetail,
  withAudioUrls,
  type ContentFullRecord,
  type ContentSummary,
  type ImageLookup,
} from "./content.mapper.js";
import { assertValidPlacements, replacePlacements, toMatchable } from "./content.placement.js";
import type { BulkActionBody, CreateContentBody, ListContentQuery, PlacementInput, UpdateContentBody } from "./content.validation.js";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Resolves image ids (from data fields, body blocks, SEO) to public image refs. */
export async function lookupImages(ids: string[]): Promise<ImageLookup> {
  if (ids.length === 0) return new Map();
  const images = await prisma.image.findMany({ where: { id: { in: ids } }, select: { ...mediaRefSelect } });
  return new Map(images.map((image) => [image.id, imageRefFromPath(image)]));
}

const slugTaken = (exceptId?: string) => async (slug: string) =>
  Boolean(await prisma.content.findFirst({ where: { slug, ...(exceptId && { NOT: { id: exceptId } }) }, select: { id: true } }));

/** The state an item will have after the save, used for publish validation. */
interface DraftState {
  type: ContentType;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  description: string | null;
  body: RichDoc;
  subtype: string | null;
  data: Record<string, unknown>;
  categoryId: string | null;
  subcategoryId: string | null;
  authorId: string | null;
  authorName: string | null;
  featuredImageId: string | null;
  thumbnailId: string | null;
  galleryCount: number;
  videoUrl: string | null;
}

const blank = (v: string | null | undefined) => !v || v.trim() === "";

/** Everything a type needs before it may go live. */
function publishErrors(state: DraftState, dataErrors: ErrorDetail[]): ErrorDetail[] {
  const def = getContentTypeDef(state.type);
  const errors: ErrorDetail[] = [...dataErrors];
  const need = (cond: boolean, path: string, message: string) => cond && errors.push({ path, message });

  need(blank(state.title), "title", `${def.core.titleLabel} is required`);
  need(Boolean(def.subtype?.required) && blank(state.subtype), "subtype", `${def.subtype?.label} is required`);
  need(Boolean(def.core.excerpt?.required) && blank(state.excerpt), "excerpt", `${def.core.excerpt?.label} is required`);
  need(
    Boolean(def.core.description?.required) && blank(state.description),
    "description",
    `${def.core.description?.label} is required`,
  );
  need(
    Boolean(def.core.body?.required) && isDocEmpty(state.body),
    "body",
    `${def.core.body?.label} is required`,
  );
  need(def.core.category === "required" && !state.categoryId, "categoryId", "Choose a category");
  need(def.core.featuredImage === "required" && !state.featuredImageId, "featuredImageId", `${def.core.featuredImageLabel} is required`);
  need(def.core.video === "required" && blank(state.videoUrl), "videoUrl", "A video URL is required");
  need(def.core.author === "profile-required" && !state.authorId, "authorId", "Choose an author");
  return errors;
}

async function assertReferencesExist(state: DraftState, gallery: { imageId: string }[], seo: unknown) {
  const imageIds = new Set<string>([
    ...(state.featuredImageId ? [state.featuredImageId] : []),
    ...(state.thumbnailId ? [state.thumbnailId] : []),
    ...gallery.map((g) => g.imageId),
    ...imageIdsInData(state.type, state.data),
    ...docImageIds(state.body),
    ...(typeof jsonObject(seo)["ogImageId"] === "string" ? [jsonObject(seo)["ogImageId"] as string] : []),
  ]);
  const [images, category, subcategory, author] = await Promise.all([
    imageIds.size ? prisma.image.findMany({ where: { id: { in: [...imageIds] } }, select: { id: true } }) : [],
    state.categoryId ? prisma.category.findUnique({ where: { id: state.categoryId }, select: { id: true, parentId: true } }) : null,
    state.subcategoryId
      ? prisma.category.findUnique({ where: { id: state.subcategoryId }, select: { id: true, parentId: true } })
      : null,
    state.authorId ? prisma.author.findUnique({ where: { id: state.authorId }, select: { id: true } }) : null,
  ]);
  const missing = [...imageIds].filter((id) => !images.some((i) => i.id === id));
  if (missing.length) throw AppError.badRequest("Some selected images no longer exist in the media library");
  if (state.categoryId && !category) throw AppError.badRequest("The selected category does not exist");
  if (category?.parentId) throw AppError.badRequest("Choose a main category; pick the subcategory in its own field");
  if (state.subcategoryId) {
    if (!subcategory) throw AppError.badRequest("The selected subcategory does not exist");
    if (!state.categoryId) throw AppError.badRequest("Choose the main category before the subcategory");
    // The subcategory must sit somewhere under the chosen main category.
    let cursor: string | null = subcategory.parentId;
    let belongs = false;
    while (cursor) {
      if (cursor === state.categoryId) {
        belongs = true;
        break;
      }
      const parent: { parentId: string | null } | null = await prisma.category.findUnique({
        where: { id: cursor },
        select: { parentId: true },
      });
      cursor = parent?.parentId ?? null;
    }
    if (!belongs) throw AppError.badRequest("That subcategory does not belong to the selected category");
  }
  if (state.authorId && !author) throw AppError.badRequest("The selected author does not exist");
}

async function canPublish(user: AuthUser) {
  return roleHasPermission(user.role, "content.publish");
}

/** A writer's piece goes live only after its editor approved it. */
function assertEditoriallyApproved(current: { editorialStatus: EditorialStatus | null } | null | undefined) {
  if (current?.editorialStatus && current.editorialStatus !== EditorialStatus.APPROVED) {
    throw AppError.forbidden("This piece is still in editorial review. Approve it in the review queue before publishing.");
  }
}

/**
 * What still blocks an item from going live, checked on the saved item. Used before a
 * writer submits: the same rules publishing uses, so approved work can be published.
 */
async function readinessErrors(id: string): Promise<ErrorDetail[]> {
  const current = await prisma.content.findUnique({ where: { id }, include: contentFullInclude });
  if (!current) throw AppError.notFound("Content not found");
  const state = buildState(current.type, {}, current);
  const { data, errors } = validateContentData(current.type, state.data, { requireAll: true });
  state.data = data;
  return publishErrors(state, errors);
}

/**
 * A writer's piece is edited in the writer workspace or the review queue until
 * it is approved; the general CMS editor takes over only after that.
 */
async function assertNotInReview(id: string) {
  const current = await prisma.content.findUnique({ where: { id }, select: { editorialStatus: true } });
  if (current?.editorialStatus && current.editorialStatus !== EditorialStatus.APPROVED) {
    throw AppError.conflict("This piece is still with its writer or in review. Edit it from the review queue.");
  }
}

async function canPlace(user: AuthUser) {
  return roleHasPermission(user.role, "content.place");
}

// ─── Queries ─────────────────────────────────────────────────────────────────

/** Admin content lists: everything made in the admin portal, plus writers' approved pieces. */
export const EDITORIALLY_VISIBLE: Prisma.ContentWhereInput = {
  OR: [{ editorialStatus: null }, { editorialStatus: EditorialStatus.APPROVED }],
};

async function listContent(query: ListContentQuery): Promise<Paginated<ContentSummary> & { counts: Record<string, number> }> {
  const base: Prisma.ContentWhereInput = {
    ...(query.type && { type: query.type }),
    ...(query.categoryId && { OR: [{ categoryId: query.categoryId }, { subcategoryId: query.categoryId }] }),
    ...(query.authorId && { authorId: query.authorId }),
    ...(query.featured !== undefined && { isFeatured: query.featured }),
    ...(query.sectionId && { placements: { some: { sectionId: query.sectionId } } }),
    ...(query.search && {
      AND: [
        {
          OR: [
            { title: { contains: query.search, mode: "insensitive" } },
            { slug: { contains: query.search, mode: "insensitive" } },
            { excerpt: { contains: query.search, mode: "insensitive" } },
            { tags: { has: query.search } },
          ],
        },
      ],
    }),
  };
  // Writers' work appears here once its editor approved it; before that it lives in the review queue.
  base.AND = [...(Array.isArray(base.AND) ? base.AND : base.AND ? [base.AND] : []), EDITORIALLY_VISIBLE];
  const where: Prisma.ContentWhereInput = { ...base, ...(query.status && { status: query.status }) };

  const [items, total, grouped] = await prisma.$transaction([
    prisma.content.findMany({
      where,
      select: contentSummarySelect,
      // Only publishedAt can be empty; those items go last.
      orderBy: [
        query.sortBy === "publishedAt" ? { publishedAt: { sort: query.sortOrder, nulls: "last" } } : { [query.sortBy]: query.sortOrder },
        { id: "desc" },
      ],
      ...getPaginationArgs(query),
    }),
    prisma.content.count({ where }),
    prisma.content.groupBy({ by: ["status"], where: base, _count: { _all: true }, orderBy: { status: "asc" } }),
  ]);
  const counts: Record<string, number> = { ALL: 0, DRAFT: 0, SCHEDULED: 0, PUBLISHED: 0, ARCHIVED: 0 };
  for (const row of grouped) {
    const n = (row._count as { _all: number })._all;
    counts[row.status] = n;
    counts["ALL"] = (counts["ALL"] ?? 0) + n;
  }
  return { items: items.map(toContentSummary), meta: buildPaginationMeta(total, query), counts };
}

async function getContent(id: string) {
  const record = await prisma.content.findUnique({ where: { id }, include: contentFullInclude });
  if (!record) throw AppError.notFound("Content not found");
  const placements = await prisma.contentPlacement.findMany({
    where: { contentId: id },
    orderBy: [{ createdAt: "asc" }],
    include: {
      section: { select: { id: true, key: true, name: true, maxItems: true, page: { select: { id: true, key: true, title: true } } } },
      route: { select: { id: true, key: true, label: true, path: true, kind: true } },
    },
  });
  const images = await lookupImages(referencedImageIds([record]));
  return {
    ...record,
    // Image relations come from the database as storage paths; the editor needs their public URLs.
    featuredImage: toMediaRef(record.featuredImage),
    thumbnail: toMediaRef(record.thumbnail),
    gallery: record.gallery.map((g) => ({ ...g, image: toMediaRef(g.image) })),
    author: record.author ? { ...record.author, avatar: toMediaRef(record.author.avatar) } : null,
    data: withAudioUrls(record.type, jsonObject(record.data)),
    body: resolveDoc(toDoc(record.body), images),
    images: Object.fromEntries(images),
    typeDef: getContentTypeDef(record.type),
    placements,
    preview: toPublicDetail(record, images),
  };
}

// ─── Mutations ───────────────────────────────────────────────────────────────

function buildState(type: ContentType, body: Partial<CreateContentBody>, current?: ContentFullRecord): DraftState {
  const pick = <K extends keyof DraftState>(key: K, fromBody: DraftState[K] | undefined, fromCurrent: DraftState[K]) =>
    fromBody === undefined ? fromCurrent : fromBody;
  return {
    type,
    title: pick("title", body.title, current?.title ?? ""),
    subtitle: pick("subtitle", body.subtitle, current?.subtitle ?? null),
    excerpt: pick("excerpt", body.excerpt, current?.excerpt ?? null),
    description: pick("description", body.description, current?.description ?? null),
    body: body.body === undefined ? toDoc(current?.body) : body.body,
    subtype: pick("subtype", body.subtype, current?.subtype ?? null),
    data: body.data === undefined ? jsonObject(current?.data) : body.data,
    categoryId: pick("categoryId", body.categoryId, current?.categoryId ?? null),
    subcategoryId: pick("subcategoryId", body.subcategoryId, current?.subcategoryId ?? null),
    authorId: pick("authorId", body.authorId, current?.authorId ?? null),
    authorName: pick("authorName", body.authorName, current?.authorName ?? null),
    featuredImageId: pick("featuredImageId", body.featuredImageId, current?.featuredImageId ?? null),
    thumbnailId: pick("thumbnailId", body.thumbnailId, current?.thumbnailId ?? null),
    galleryCount: body.gallery?.length ?? current?.gallery.length ?? 0,
    videoUrl: pick("videoUrl", body.videoUrl === "" ? null : body.videoUrl, current?.videoUrl ?? null),
  };
}

/** Works out status/publishedAt/scheduledAt for the requested intent. */
function resolveStatus(
  intent: CreateContentBody["intent"],
  current: { status: ContentStatus; publishedAt: Date | null } | null,
  body: { publishedAt?: Date | null; scheduledAt?: Date | null },
) {
  const now = new Date();
  switch (intent) {
    case "publish":
      return {
        status: ContentStatus.PUBLISHED,
        publishedAt: body.publishedAt ?? (current?.status === ContentStatus.PUBLISHED ? current.publishedAt : null) ?? now,
        scheduledAt: null,
        archivedAt: null,
      };
    case "schedule": {
      if (!body.scheduledAt) throw AppError.badRequest("Choose when to publish", [{ path: "scheduledAt", message: "Required" }]);
      if (body.scheduledAt.getTime() <= now.getTime() + 30_000) {
        throw AppError.badRequest("The scheduled time must be in the future", [{ path: "scheduledAt", message: "Pick a future time" }]);
      }
      return { status: ContentStatus.SCHEDULED, publishedAt: body.scheduledAt, scheduledAt: body.scheduledAt, archivedAt: null };
    }
    case "draft":
      return { status: ContentStatus.DRAFT, scheduledAt: null, archivedAt: null };
    default:
      return body.publishedAt !== undefined ? { publishedAt: body.publishedAt } : {};
  }
}

function contentWriteData(state: DraftState, body: Partial<CreateContentBody>) {
  const readMinutes =
    body.readMinutes !== undefined
      ? body.readMinutes
      : getContentTypeDef(state.type).core.readMinutes && !isDocEmpty(state.body)
        ? docReadMinutes(state.body)
        : undefined;
  return {
    ...(body.title !== undefined && { title: body.title }),
    ...(body.subtitle !== undefined && { subtitle: body.subtitle }),
    ...(body.excerpt !== undefined && { excerpt: body.excerpt }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.body !== undefined && { body: nullableJson(body.body) }),
    ...(body.subtype !== undefined && { subtype: body.subtype || null }),
    ...(body.data !== undefined && { data: asJson(state.data) }),
    ...(body.authorName !== undefined && { authorName: body.authorName }),
    ...(body.featuredImageAlt !== undefined && { featuredImageAlt: body.featuredImageAlt }),
    ...(body.featuredImageCaption !== undefined && { featuredImageCaption: body.featuredImageCaption }),
    ...(body.videoUrl !== undefined && { videoUrl: body.videoUrl || null }),
    ...(body.links !== undefined && { links: asJson(body.links) }),
    ...(body.ctas !== undefined && { ctas: asJson(body.ctas) }),
    ...(body.tags !== undefined && { tags: [...new Set(body.tags)] }),
    ...(body.seo !== undefined && { seo: nullableJson(body.seo) }),
    ...(readMinutes !== undefined && { readMinutes }),
    ...(body.views !== undefined && { views: body.views }),
    ...(body.isFeatured !== undefined && { isFeatured: body.isFeatured }),
  };
}

const relationData = (body: Partial<CreateContentBody>) => ({
  ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
  ...(body.subcategoryId !== undefined && { subcategoryId: body.subcategoryId }),
  ...(body.authorId !== undefined && { authorId: body.authorId }),
  ...(body.thumbnailId !== undefined && { thumbnailId: body.thumbnailId }),
  ...(body.featuredImageId !== undefined && { featuredImageId: body.featuredImageId }),
});

async function prepare(type: ContentType, body: Partial<CreateContentBody>, user: AuthUser, current?: ContentFullRecord) {
  const goingLive = body.intent === "publish" || body.intent === "schedule";
  const editingLive = current && (current.status === ContentStatus.PUBLISHED || current.status === ContentStatus.SCHEDULED);
  if (goingLive) assertEditoriallyApproved(current);
  if ((goingLive || (editingLive && body.intent !== "draft")) && !(await canPublish(user))) {
    throw AppError.forbidden(
      goingLive ? "You can save drafts, but publishing needs an editor" : "Editing live content needs publish permission",
    );
  }
  if (body.intent === "draft" && editingLive && !(await canPublish(user))) {
    throw AppError.forbidden("Unpublishing needs publish permission");
  }
  if (body.placements !== undefined && !(await canPlace(user))) {
    throw AppError.forbidden("You do not have permission to change where content appears");
  }

  const state = buildState(type, body, current);
  const willBeLive = goingLive || (editingLive && body.intent !== "draft");
  const { data, errors: dataErrors } = validateContentData(type, state.data, { requireAll: Boolean(willBeLive) });
  state.data = data;
  if (dataErrors.length && !willBeLive) {
    // Drafts may be incomplete, but whatever *is* filled in must be valid.
    throw AppError.badRequest("Some fields are invalid", dataErrors);
  }
  if (willBeLive) {
    const errors = publishErrors(state, dataErrors);
    if (errors.length) throw AppError.badRequest("Complete the required fields before publishing", errors);
  }
  await assertReferencesExist(state, body.gallery ?? [], body.seo);
  if (body.placements?.length) {
    await assertValidPlacements(await toMatchable(state), body.placements);
  }
  return state;
}

/**
 * The animation package to store for this save. It runs as script on the public
 * page, so only administrators may attach, change or switch it; a save that
 * repeats the current value is fine for anyone. Undefined = leave as it is.
 */
async function resolveInteractive(
  type: ContentType,
  body: Pick<Partial<CreateContentBody>, "interactive">,
  user: AuthUser,
  currentValue?: unknown,
): Promise<StoredInteractive | null | undefined> {
  const wanted = body.interactive;
  if (wanted === undefined) return undefined;
  const current = storedInteractive(currentValue);
  if (!wanted && !current) return undefined;
  if (wanted && current && wanted.packageId === current.packageId && wanted.enabled === current.enabled) return undefined;
  if (user.role !== Role.ADMIN) throw AppError.forbidden("Only administrators can change an article's custom animation");
  if (!wanted) return null;
  if (!getContentTypeDef(type).core.body) throw AppError.badRequest("This content type has no article page for an animation");
  return { ...(await loadInteractivePackage(wanted.packageId)), enabled: wanted.enabled };
}

async function createContent(body: CreateContentBody, user: AuthUser) {
  const state = await prepare(body.type, body, user);
  if (body.slug && (await slugTaken()(body.slug))) throw AppError.conflict("Another item already uses this slug");
  const slug = body.slug ?? (await uniqueSlug(body.title, slugTaken()));
  const interactive = await resolveInteractive(body.type, body, user);

  const id = await prisma.$transaction(async (tx) => {
    const created = await tx.content.create({
      data: {
        type: body.type,
        slug,
        title: body.title,
        status: ContentStatus.DRAFT,
        ...contentWriteData(state, { ...body, data: state.data }),
        data: asJson(state.data),
        interactive: nullableJson(interactive),
        ...relationData(body),
        ...resolveStatus(body.intent, null, body),
        createdById: user.id,
        updatedById: user.id,
        gallery: body.gallery?.length
          ? { create: body.gallery.map((g, order) => ({ imageId: g.imageId, caption: g.caption ?? null, alt: g.alt ?? null, order })) }
          : undefined,
      },
      select: { id: true },
    });
    if (body.placements) await replacePlacements(tx, created.id, body.placements);
    return created.id;
  });
  return getContent(id);
}

async function updateContent(id: string, body: UpdateContentBody, user: AuthUser) {
  const current = await prisma.content.findUnique({ where: { id }, include: contentFullInclude });
  if (!current) throw AppError.notFound("Content not found");
  if (body.expectedUpdatedAt && Math.abs(current.updatedAt.getTime() - body.expectedUpdatedAt.getTime()) > 1) {
    throw AppError.conflict(
      `${current.updatedBy?.name ?? "Someone"} changed this item while you were editing. Reload to see their changes.`,
    );
  }
  const state = await prepare(current.type, body, user, current);
  if (body.slug && body.slug !== current.slug && (await slugTaken(id)(body.slug))) {
    throw AppError.conflict("Another item already uses this slug");
  }
  const interactive = await resolveInteractive(current.type, body, user, current.interactive);

  await prisma.$transaction(async (tx) => {
    await tx.content.update({
      where: { id },
      data: {
        ...(body.slug !== undefined && { slug: body.slug }),
        ...contentWriteData(state, { ...body, data: body.data === undefined ? undefined : state.data }),
        interactive: nullableJson(interactive),
        ...relationData(body),
        ...resolveStatus(body.intent, current, body),
        updatedById: user.id,
      },
    });
    if (body.gallery !== undefined) {
      await tx.contentMedia.deleteMany({ where: { contentId: id } });
      if (body.gallery.length) {
        await tx.contentMedia.createMany({
          data: body.gallery.map((g, order) => ({ contentId: id, imageId: g.imageId, caption: g.caption ?? null, alt: g.alt ?? null, order })),
        });
      }
    }
    if (body.placements !== undefined) await replacePlacements(tx, id, body.placements);
  });
  return getContent(id);
}

async function setPlacements(id: string, placements: PlacementInput[], user: AuthUser) {
  if (!(await canPlace(user))) throw AppError.forbidden("You do not have permission to change where content appears");
  const current = await prisma.content.findUnique({ where: { id } });
  if (!current) throw AppError.notFound("Content not found");
  await assertValidPlacements(await toMatchable(current), placements);
  await prisma.$transaction(async (tx) => replacePlacements(tx, id, placements));
  return getContent(id);
}

async function transition(id: string, action: "publish" | "unpublish" | "archive" | "restore" | "schedule", user: AuthUser, scheduledAt?: Date) {
  if (!(await canPublish(user))) throw AppError.forbidden("Publishing needs the content.publish permission");
  const current = await prisma.content.findUnique({ where: { id }, include: contentFullInclude });
  if (!current) throw AppError.notFound("Content not found");

  if (action === "publish" || action === "schedule") {
    assertEditoriallyApproved(current);
    const state = buildState(current.type, {}, current);
    const { data, errors } = validateContentData(current.type, state.data, { requireAll: true });
    state.data = data;
    const problems = publishErrors(state, errors);
    if (problems.length) throw AppError.badRequest("Complete the required fields before publishing", problems);
  }
  const now = new Date();
  const data: Prisma.ContentUpdateInput =
    action === "publish"
      ? { ...resolveStatus("publish", current, {}) }
      : action === "schedule"
        ? { ...resolveStatus("schedule", current, { scheduledAt }) }
        : action === "unpublish" || action === "restore"
          ? { status: ContentStatus.DRAFT, scheduledAt: null, archivedAt: null }
          : { status: ContentStatus.ARCHIVED, archivedAt: now, scheduledAt: null };
  await prisma.content.update({ where: { id }, data: { ...data, updatedBy: { connect: { id: user.id } } } });
  return getContent(id);
}

async function duplicateContent(id: string, user: AuthUser) {
  const source = await prisma.content.findUnique({ where: { id }, include: contentFullInclude });
  if (!source) throw AppError.notFound("Content not found");
  const slug = await uniqueSlug(`${source.slug}-copy`, slugTaken());
  const copy = await prisma.content.create({
    data: {
      type: source.type,
      status: ContentStatus.DRAFT,
      slug,
      title: `${source.title} (কপি)`,
      subtitle: source.subtitle,
      excerpt: source.excerpt,
      description: source.description,
      body: nullableJson(source.body),
      subtype: source.subtype,
      data: asJson(source.data),
      categoryId: source.categoryId,
      subcategoryId: source.subcategoryId,
      authorId: source.authorId,
      authorName: source.authorName,
      thumbnailId: source.thumbnailId,
      featuredImageId: source.featuredImageId,
      featuredImageAlt: source.featuredImageAlt,
      featuredImageCaption: source.featuredImageCaption,
      videoUrl: source.videoUrl,
      links: asJson(source.links),
      ctas: asJson(source.ctas),
      tags: source.tags,
      seo: nullableJson(source.seo),
      interactive: nullableJson(source.interactive),
      readMinutes: source.readMinutes,
      createdById: user.id,
      updatedById: user.id,
      gallery: {
        create: source.gallery.map((g) => ({ imageId: g.imageId, caption: g.caption, alt: g.alt, order: g.order })),
      },
    },
    select: { id: true },
  });
  return getContent(copy.id);
}

async function deleteContent(id: string) {
  const content = await prisma.content.findUnique({ where: { id }, select: { id: true, title: true, type: true } });
  if (!content) throw AppError.notFound("Content not found");
  await prisma.content.delete({ where: { id } });
  return content;
}

async function bulkAction(body: BulkActionBody, user: AuthUser) {
  const needs =
    body.action === "delete" ? "content.delete" : body.action === "feature" || body.action === "unfeature" ? "content.edit" : "content.publish";
  if (!(await roleHasPermission(user.role, needs))) throw AppError.forbidden(`Missing permission: ${needs}`);

  const done: string[] = [];
  const failed: { id: string; reason: string }[] = [];
  for (const id of body.ids) {
    try {
      if (body.action === "delete") await deleteContent(id);
      else if (body.action === "feature" || body.action === "unfeature") {
        await prisma.content.update({ where: { id }, data: { isFeatured: body.action === "feature", updatedById: user.id } });
      } else await transition(id, body.action, user);
      done.push(id);
    } catch (error) {
      failed.push({ id, reason: error instanceof AppError ? error.message : "Failed" });
    }
  }
  return { done, failed };
}

// ─── Preview of unsaved changes ──────────────────────────────────────────────

const PREVIEW_TTL_MS = 30 * 60 * 1000;
const previews = new Map<string, { expiresAt: number; payload: unknown }>();

/**
 * Builds the public detail shape from the editor's current (possibly unsaved)
 * form and keeps it in memory under a random token. The public site renders it
 * with its normal components at /preview?token=<token>.
 */
async function createPreview(body: CreateContentBody & { id?: string }, user: AuthUser) {
  const state = buildState(body.type, body);
  const { data } = validateContentData(body.type, state.data, { requireAll: false });
  const [category, subcategory, author, images] = await Promise.all([
    state.categoryId ? prisma.category.findUnique({ where: { id: state.categoryId } }) : null,
    state.subcategoryId ? prisma.category.findUnique({ where: { id: state.subcategoryId } }) : null,
    state.authorId ? prisma.author.findUnique({ where: { id: state.authorId }, include: { avatar: { select: mediaRefSelect } } }) : null,
    prisma.image.findMany({
      where: {
        id: {
          in: [
            ...(state.featuredImageId ? [state.featuredImageId] : []),
            ...(state.thumbnailId ? [state.thumbnailId] : []),
            ...(body.gallery ?? []).map((g) => g.imageId),
            ...imageIdsInData(body.type, data),
            ...docImageIds(state.body),
          ],
        },
      },
      select: mediaRefSelect,
    }),
  ]);
  const byId = new Map(images.map((i) => [i.id, i]));
  // Without an animation in the request, the saved one is previewed.
  const saved = body.id ? await prisma.content.findUnique({ where: { id: body.id }, select: { interactive: true } }) : null;
  const interactive = await resolveInteractive(body.type, body, user, saved?.interactive);
  const now = new Date();
  const fake = {
    id: body.id ?? "preview",
    type: body.type,
    status: ContentStatus.DRAFT,
    slug: body.slug ?? "preview",
    title: state.title || "(শিরোনাম নেই)",
    subtitle: state.subtitle,
    excerpt: state.excerpt,
    description: state.description,
    body: state.body,
    subtype: state.subtype,
    data,
    categoryId: state.categoryId,
    category: category ? { id: category.id, name: category.name, slug: category.slug, parentId: category.parentId } : null,
    subcategoryId: state.subcategoryId,
    subcategory: subcategory ? { id: subcategory.id, name: subcategory.name, slug: subcategory.slug, parentId: subcategory.parentId } : null,
    authorId: state.authorId,
    author,
    authorName: state.authorName,
    thumbnailId: state.thumbnailId,
    thumbnail: state.thumbnailId ? (byId.get(state.thumbnailId) ?? null) : null,
    featuredImageId: state.featuredImageId,
    featuredImage: state.featuredImageId ? (byId.get(state.featuredImageId) ?? null) : null,
    featuredImageAlt: body.featuredImageAlt ?? null,
    featuredImageCaption: body.featuredImageCaption ?? null,
    videoUrl: state.videoUrl,
    links: body.links ?? [],
    ctas: body.ctas ?? [],
    tags: body.tags ?? [],
    seo: body.seo ?? null,
    interactive: interactive === undefined ? (saved?.interactive ?? null) : interactive,
    views: body.views ?? 0,
    readMinutes: body.readMinutes ?? (isDocEmpty(state.body) ? null : docReadMinutes(state.body)),
    isFeatured: body.isFeatured ?? false,
    publishedAt: body.publishedAt ?? now,
    scheduledAt: body.scheduledAt ?? null,
    archivedAt: null,
    createdById: null,
    createdBy: null,
    updatedById: null,
    updatedBy: null,
    createdAt: now,
    updatedAt: now,
    gallery: (body.gallery ?? [])
      .filter((g) => byId.has(g.imageId))
      .map((g, order) => ({
        id: `g${order}`,
        contentId: body.id ?? "preview",
        imageId: g.imageId,
        order,
        caption: g.caption ?? null,
        alt: g.alt ?? null,
        image: byId.get(g.imageId)!,
      })),
  } as unknown as ContentFullRecord;

  const lookup = new Map(images.map((i) => [i.id, imageRefFromPath(i)]));
  const payload = toPublicDetail(fake, lookup, now);

  for (const [key, value] of previews) if (value.expiresAt < Date.now()) previews.delete(key);
  const token = randomBytes(24).toString("base64url");
  previews.set(token, { expiresAt: Date.now() + PREVIEW_TTL_MS, payload });
  return { token, expiresAt: new Date(Date.now() + PREVIEW_TTL_MS) };
}

function getPreview(token: string) {
  const entry = previews.get(token);
  if (!entry || entry.expiresAt < Date.now()) throw AppError.notFound("This preview has expired. Open it again from the editor.");
  return entry.payload;
}

// ─── Scheduled publishing ────────────────────────────────────────────────────

/** Publishes every scheduled item whose time has come. Runs every 30 seconds. */
async function publishDueContent(): Promise<number> {
  const due = await prisma.content.findMany({
    where: { status: ContentStatus.SCHEDULED, scheduledAt: { lte: new Date() } },
    select: { id: true, title: true, scheduledAt: true },
  });
  for (const item of due) {
    await prisma.content.update({
      where: { id: item.id },
      data: { status: ContentStatus.PUBLISHED, publishedAt: item.scheduledAt, scheduledAt: null },
    });
    await logSystemActivity({ action: "publish", entityType: "content", entityId: item.id, entityLabel: item.title, details: { scheduled: true } });
  }
  if (due.length) notifyFrontend();
  return due.length;
}

let schedulerTimer: ReturnType<typeof setInterval> | null = null;

export function startContentScheduler() {
  if (schedulerTimer) return;
  const tick = () =>
    publishDueContent()
      .then((count) => count && logger.info({ count }, "Published scheduled content"))
      .catch((error: unknown) => logger.error({ err: error }, "Scheduled publishing failed"));
  void tick();
  schedulerTimer = setInterval(tick, 30_000);
  schedulerTimer.unref();
}

export function stopContentScheduler() {
  if (schedulerTimer) clearInterval(schedulerTimer);
  schedulerTimer = null;
}

export const contentService = {
  listContent,
  getContent,
  createContent,
  updateContent,
  setPlacements,
  transition,
  duplicateContent,
  deleteContent,
  bulkAction,
  createPreview,
  getPreview,
  publishDueContent,
  readinessErrors,
  assertNotInReview,
};
