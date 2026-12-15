import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import { AppError } from "../../errors/app-error.js";
import { requirePermission } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { SLUG_PATTERN, uniqueSlug } from "../../utils/slug.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";

// ─── Validation ──────────────────────────────────────────────────────────────

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

const idParams = z.object({ id: z.uuid("Invalid author id") });

const listQuery = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  columnists: z.stringbool().optional(),
});

const authorBody = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  slug: z.string().trim().toLowerCase().max(160).regex(SLUG_PATTERN, "Use letters, numbers and hyphens").optional(),
  designation: optionalText(300),
  column: optionalText(200),
  bio: optionalText(5000),
  avatarId: z.uuid().nullable().optional(),
  isActive: z.boolean().default(true),
  order: z.number().int().min(0).max(10_000).optional(),
});

const updateBody = authorBody.partial().extend({ isActive: z.boolean().optional() });

type AuthorBody = z.infer<typeof authorBody>;
type UpdateAuthorBody = z.infer<typeof updateBody>;

// ─── Service ─────────────────────────────────────────────────────────────────

const include = { avatar: { select: mediaRefSelect }, _count: { select: { contents: true } } } satisfies Prisma.AuthorInclude;

type AuthorRecord = Prisma.AuthorGetPayload<{ include: typeof include }>;

const toResponse = ({ avatar, _count, ...author }: AuthorRecord) => ({
  ...author,
  avatar: toMediaRef(avatar),
  isColumnist: Boolean(author.column),
  contentCount: _count.contents,
  href: author.column ? `/opinion/author/${encodeURIComponent(author.slug)}` : null,
});

const slugTaken = (exceptId?: string) => async (slug: string) =>
  Boolean(await prisma.author.findFirst({ where: { slug, ...(exceptId && { NOT: { id: exceptId } }) }, select: { id: true } }));

async function assertAvatar(avatarId: string | null | undefined) {
  if (avatarId && !(await prisma.image.findUnique({ where: { id: avatarId }, select: { id: true } }))) {
    throw AppError.badRequest("The selected avatar no longer exists");
  }
}

export const authorService = {
  async list(query: z.infer<typeof listQuery>) {
    const authors = await prisma.author.findMany({
      where: {
        ...(query.columnists !== undefined && { column: query.columnists ? { not: null } : null }),
        ...(query.search && {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { column: { contains: query.search, mode: "insensitive" } },
          ],
        }),
      },
      include,
      orderBy: [{ order: "asc" }, { name: "asc" }],
    });
    return authors.map(toResponse);
  },
  async get(id: string) {
    const author = await prisma.author.findUnique({ where: { id }, include });
    if (!author) throw AppError.notFound("Author not found");
    return toResponse(author);
  },
  async create(body: AuthorBody) {
    await assertAvatar(body.avatarId);
    if (body.slug && (await slugTaken()(body.slug))) throw AppError.conflict("Another author already uses this slug");
    const slug = body.slug ?? (await uniqueSlug(body.name, slugTaken()));
    const order = body.order ?? ((await prisma.author.aggregate({ _max: { order: true } }))._max.order ?? -1) + 1;
    const author = await prisma.author.create({ data: { ...body, slug, order }, include });
    return toResponse(author);
  },
  async update(id: string, body: UpdateAuthorBody) {
    await assertAvatar(body.avatarId);
    if (body.slug && (await slugTaken(id)(body.slug))) throw AppError.conflict("Another author already uses this slug");
    const author = await prisma.author.update({ where: { id }, data: body, include });
    return toResponse(author);
  },
  async remove(id: string, force: boolean) {
    const author = await prisma.author.findUnique({ where: { id }, include });
    if (!author) throw AppError.notFound("Author not found");
    if (author._count.contents > 0 && !force) {
      throw AppError.conflict(
        `${author._count.contents} item${author._count.contents === 1 ? "" : "s"} use this author. Deleting keeps them with the name as a plain byline.`,
      );
    }
    await prisma.$transaction([
      // Keep the byline readable on content that pointed at this author.
      prisma.content.updateMany({ where: { authorId: id, authorName: null }, data: { authorName: author.name } }),
      prisma.author.delete({ where: { id } }),
    ]);
    return author;
  },
};

// ─── Routes ──────────────────────────────────────────────────────────────────

/** Mounted at /cms/authors. Reading is open to all staff (needed by the editor). */
export const AuthorRoutes = Router();
const manage = requirePermission("authors.manage");

AuthorRoutes.get(
  "/",
  validateRequest({ query: listQuery }),
  catchAsync(async (req: Request, res: Response) => {
    sendResponse(res, { message: "Authors retrieved", data: await authorService.list(validatedQuery(req)) });
  }),
);

AuthorRoutes.get(
  "/:id",
  validateRequest({ params: idParams }),
  catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    sendResponse(res, { message: "Author retrieved", data: await authorService.get(req.params.id) });
  }),
);

AuthorRoutes.post(
  "/",
  manage,
  validateRequest({ body: authorBody }),
  catchAsync(async (req: Request<NoParams, unknown, AuthorBody>, res: Response) => {
    const author = await authorService.create(req.body);
    await logActivity(req, { action: "create", entityType: "author", entityId: author.id, entityLabel: author.name });
    notifyFrontend();
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Author created", data: author });
  }),
);

AuthorRoutes.patch(
  "/:id",
  manage,
  validateRequest({ params: idParams, body: updateBody }),
  catchAsync(async (req: Request<{ id: string }, unknown, UpdateAuthorBody>, res: Response) => {
    const author = await authorService.update(req.params.id, req.body);
    await logActivity(req, { action: "update", entityType: "author", entityId: author.id, entityLabel: author.name });
    notifyFrontend();
    sendResponse(res, { message: "Author updated", data: author });
  }),
);

AuthorRoutes.delete(
  "/:id",
  manage,
  validateRequest({ params: idParams, query: z.object({ force: z.stringbool().default(false) }) }),
  catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const { force } = validatedQuery<{ force: boolean }>(req);
    const author = await authorService.remove(req.params.id, force);
    await logActivity(req, { action: "delete", entityType: "author", entityId: author.id, entityLabel: author.name });
    notifyFrontend();
    sendResponse(res, { message: "Author deleted", data: null });
  }),
);
