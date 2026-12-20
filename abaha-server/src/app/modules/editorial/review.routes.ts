import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import { EditorialStatus, Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import { ROLE_LABELS } from "../../constants/permissions.js";
import { AppError } from "../../errors/app-error.js";
import { requirePermission, requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { hashPassword } from "../../utils/password.js";
import { buildPaginationMeta, getPaginationArgs, paginationQuerySchema } from "../../utils/pagination.js";
import { sendResponse } from "../../utils/send-response.js";
import { logActivity } from "../../utils/activity-log.js";
import { contentService } from "../content/content.service.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";
import { passwordSchema } from "../staff/staff.module.js";
import * as editorial from "./editorial.service.js";
import {
  commentBody,
  commentParams,
  idParams,
  listWorkQuery,
  notificationsQuery,
  optionalMessageBody,
  readNotificationsBody,
  requestChangesBody,
  resolveBody,
  revisionParams,
  saveWorkBody,
  type ListWorkQuery,
} from "./editorial.validation.js";

type Id = { id: string };
const params = validateRequest({ params: idParams });

/** The piece with everything the workspace screen shows. */
async function workspace(id: string) {
  const [ws, readiness] = await Promise.all([editorial.loadWorkspace(id), contentService.readinessErrors(id)]);
  return { ...ws, readiness };
}

// ─── Review queue: /cms/reviews ──────────────────────────────────────────────

export const ReviewRoutes = Router();
ReviewRoutes.use(requirePermission("reviews.manage"));

ReviewRoutes.get(
  "/",
  validateRequest({ query: listWorkQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const query = validatedQuery<ListWorkQuery>(req);
    // Drafts the writer hasn't sent yet are theirs; the queue starts at submission.
    const base: Prisma.ContentWhereInput = {
      AND: [editorial.reviewScope(requireUser(req)), editorial.SENT_TO_EDITOR],
    };
    const { items, meta, counts } = await editorial.listWork(base, {
      ...query,
      sortBy: query.sortBy === "updatedAt" && !query.status ? "submittedAt" : query.sortBy,
    });
    res.status(HttpStatus.OK).json({ success: true, message: "Review queue", data: items, meta, counts });
  }),
);

ReviewRoutes.get(
  "/:id",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    await editorial.findForEditor(req.params.id, requireUser(req));
    sendResponse(res, { message: "Piece under review", data: await workspace(req.params.id) });
  }),
);

/** Opening a submission tells the writer their editor is on it. */
ReviewRoutes.post(
  "/:id/start",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    const started = await editorial.startReview(req, req.params.id, requireUser(req));
    sendResponse(res, { message: started ? "Review started" : "Already in review", data: { started } });
  }),
);

/** The editor's direct corrections while reviewing. */
ReviewRoutes.patch(
  "/:id",
  validateRequest({ params: idParams, body: saveWorkBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof saveWorkBody>>, res: Response) => {
    const me = requireUser(req);
    const record = await editorial.findForEditor(req.params.id, me);
    editorial.assertStatus(
      record,
      [...editorial.AWAITING_EDITOR, EditorialStatus.APPROVED],
      "The writer is working on this piece. Edit it after they resubmit.",
    );
    // Editing pulls a waiting submission into review.
    if (record.editorialStatus === EditorialStatus.SUBMITTED) await editorial.startReview(req, record.id, me);
    const saved = await editorial.saveWork(record, req.body, me);
    if (saved.revisionCreated) {
      await editorial.notify(
        [record.writerId],
        { type: "edited", title: `${me.name} edited “${saved.title || record.title}”`, contentId: record.id },
        me,
      );
      await editorial.logEditorial(req, "editor-edit", record);
    }
    sendResponse(res, { message: "Saved", data: saved });
  }),
);

ReviewRoutes.post(
  "/:id/request-changes",
  validateRequest({ params: idParams, body: requestChangesBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof requestChangesBody>>, res: Response) => {
    await editorial.requestChanges(req, req.params.id, requireUser(req), req.body.message, req.body.quote);
    sendResponse(res, { message: "Sent back to the writer", data: await workspace(req.params.id) });
  }),
);

ReviewRoutes.post(
  "/:id/approve",
  validateRequest({ params: idParams, body: optionalMessageBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof optionalMessageBody>>, res: Response) => {
    await editorial.approve(req, req.params.id, requireUser(req), req.body.message);
    sendResponse(res, { message: "Approved. It can now be published.", data: await workspace(req.params.id) });
  }),
);

ReviewRoutes.post(
  "/:id/comments",
  validateRequest({ params: idParams, body: commentBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof commentBody>>, res: Response) => {
    const me = requireUser(req);
    const record = await editorial.findForEditor(req.params.id, me);
    await editorial.addComment(req, record, me, req.body);
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Comment added", data: await editorial.loadThreads(record.id) });
  }),
);

ReviewRoutes.post(
  "/:id/comments/:commentId/resolve",
  validateRequest({ params: commentParams, body: resolveBody }),
  catchAsync(async (req: Request<{ id: string; commentId: string }, unknown, z.infer<typeof resolveBody>>, res: Response) => {
    const me = requireUser(req);
    await editorial.findForEditor(req.params.id, me);
    await editorial.setResolved(req.params.commentId, { AND: [{ id: req.params.id }, editorial.reviewScope(me)] }, me, req.body.resolved);
    sendResponse(res, { message: req.body.resolved ? "Resolved" : "Reopened", data: await editorial.loadThreads(req.params.id) });
  }),
);

ReviewRoutes.get(
  "/:id/revisions/:revisionId",
  validateRequest({ params: revisionParams }),
  catchAsync(async (req: Request<{ id: string; revisionId: string }>, res: Response) => {
    await editorial.findForEditor(req.params.id, requireUser(req));
    sendResponse(res, { message: "Version", data: await editorial.getRevision(req.params.id, req.params.revisionId) });
  }),
);

ReviewRoutes.post(
  "/:id/revisions/:revisionId/restore",
  validateRequest({ params: revisionParams }),
  catchAsync(async (req: Request<{ id: string; revisionId: string }>, res: Response) => {
    const me = requireUser(req);
    const record = await editorial.findForEditor(req.params.id, me);
    editorial.assertStatus(record, [...editorial.AWAITING_EDITOR, EditorialStatus.APPROVED], "The writer is working on this piece right now.");
    const number = await editorial.restoreRevision(req, record, req.params.revisionId, me);
    sendResponse(res, { message: `Version ${number} restored`, data: await workspace(req.params.id) });
  }),
);

// ─── Writer accounts: /cms/writers ───────────────────────────────────────────

export const WritersRoutes = Router();
WritersRoutes.use(requirePermission("writers.manage"));

const writerSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  lastLoginAt: true,
  avatar: { select: mediaRefSelect },
  editor: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

type WriterRecord = Prisma.UserGetPayload<{ select: typeof writerSelect }>;
const toWriter = ({ avatar, ...w }: WriterRecord) => ({ ...w, avatar: toMediaRef(avatar), roleLabel: ROLE_LABELS[w.role] });

const isAdmin = (req: Request) => requireUser(req).role === Role.ADMIN;

/** Admins may place a writer under any active editor (or admin); editors only under themselves. */
async function resolveEditorId(req: Request, requested: string | null | undefined): Promise<string> {
  const me = requireUser(req);
  if (!requested || requested === me.id) return me.id;
  if (!isAdmin(req)) throw AppError.forbidden("Only an admin can assign a writer to another editor");
  const editor = await prisma.user.findUnique({ where: { id: requested }, select: { role: true, isActive: true } });
  if (!editor?.isActive || (editor.role !== Role.EDITOR && editor.role !== Role.ADMIN)) {
    throw AppError.badRequest("Choose an active editor");
  }
  return requested;
}

async function findWriter(req: Request, id: string) {
  const writer = await prisma.user.findFirst({ where: { id, ...editorial.writerScope(requireUser(req)) }, select: writerSelect });
  if (!writer) throw AppError.notFound("Writer not found");
  return writer;
}

/** Per-writer counts for the writers table. */
async function statsFor(writerIds: string[]) {
  if (!writerIds.length) return new Map<string, Record<string, number>>();
  const rows = await prisma.content.groupBy({
    by: ["writerId", "editorialStatus"],
    where: { writerId: { in: writerIds }, editorialStatus: { not: null } },
    _count: { _all: true },
    _sum: { wordCount: true },
  });
  const map = new Map<string, Record<string, number>>();
  for (const r of rows) {
    const s = map.get(r.writerId!) ?? { total: 0, WRITING: 0, SUBMITTED: 0, IN_REVIEW: 0, CHANGES_REQUESTED: 0, APPROVED: 0, words: 0 };
    s[r.editorialStatus!] = r._count._all;
    s.total = (s.total ?? 0) + r._count._all;
    s.words = (s.words ?? 0) + (r._sum.wordCount ?? 0);
    map.set(r.writerId!, s);
  }
  return map;
}

const listWritersQuery = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(200).optional(),
  isActive: z.stringbool().optional(),
  editorId: z.uuid().optional(),
});

WritersRoutes.get(
  "/",
  validateRequest({ query: listWritersQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const query = validatedQuery<z.infer<typeof listWritersQuery>>(req);
    const where: Prisma.UserWhereInput = {
      ...editorial.writerScope(requireUser(req)),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
      ...(query.editorId && isAdmin(req) && { editorId: query.editorId }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: "insensitive" } },
          { email: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    const [writers, total] = await prisma.$transaction([
      prisma.user.findMany({ where, select: writerSelect, orderBy: { createdAt: query.sortOrder }, ...getPaginationArgs(query) }),
      prisma.user.count({ where }),
    ]);
    const stats = await statsFor(writers.map((w) => w.id));
    // Admins pick the editor in the form.
    const editors = isAdmin(req)
      ? await prisma.user.findMany({
          where: { role: { in: [Role.EDITOR, Role.ADMIN] }, isActive: true },
          select: { id: true, name: true, role: true },
          orderBy: { name: "asc" },
        })
      : null;
    res.status(HttpStatus.OK).json({
      success: true,
      message: "Writers",
      data: writers.map((w) => ({ ...toWriter(w), stats: stats.get(w.id) ?? null })),
      meta: buildPaginationMeta(total, query),
      editors,
    });
  }),
);

WritersRoutes.get(
  "/:id",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    const writer = await findWriter(req, req.params.id);
    const [stats, recent, activity] = await Promise.all([
      editorial.workStats({ writerId: writer.id, editorialStatus: { not: null } }),
      prisma.content.findMany({
        where: { writerId: writer.id, editorialStatus: { not: null } },
        select: editorial.editorialSummarySelect,
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
      editorial.writerActivity(writer.id, { page: 1, limit: 20 }),
    ]);
    sendResponse(res, {
      message: "Writer",
      data: { writer: toWriter(writer), stats, recent: recent.map(editorial.toEditorialSummary), activity: activity.items },
    });
  }),
);

const createWriterBody = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.email("Enter a valid email address").trim().toLowerCase().max(255),
  password: passwordSchema,
  editorId: z.uuid().nullable().optional(),
});

WritersRoutes.post(
  "/",
  validateRequest({ body: createWriterBody }),
  catchAsync(async (req: Request<NoParams, unknown, z.infer<typeof createWriterBody>>, res: Response) => {
    const existing = await prisma.user.findUnique({ where: { email: req.body.email }, select: { id: true } });
    if (existing) throw AppError.conflict("An account with this email already exists");
    const editorId = await resolveEditorId(req, req.body.editorId);
    const writer = await prisma.user.create({
      data: { name: req.body.name, email: req.body.email, role: Role.WRITER, password: await hashPassword(req.body.password), editorId },
      select: writerSelect,
    });
    await logActivity(req, { action: "create", entityType: "user", entityId: writer.id, entityLabel: `${writer.name} (Writer)` });
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Writer account created", data: toWriter(writer) });
  }),
);

const updateWriterBody = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
  editorId: z.uuid().optional(),
});

WritersRoutes.patch(
  "/:id",
  validateRequest({ params: idParams, body: updateWriterBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof updateWriterBody>>, res: Response) => {
    const current = await findWriter(req, req.params.id);
    const editorId = req.body.editorId !== undefined ? await resolveEditorId(req, req.body.editorId) : undefined;
    const writer = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: current.id },
        data: { name: req.body.name, isActive: req.body.isActive, ...(editorId && { editorId }) },
        select: writerSelect,
      });
      if (req.body.isActive === false) {
        await tx.session.updateMany({ where: { userId: updated.id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      // Work waiting for review follows the writer to their new editor.
      if (editorId && editorId !== current.editor?.id) {
        await tx.content.updateMany({
          where: { writerId: updated.id, editorialStatus: { in: [EditorialStatus.WRITING, EditorialStatus.SUBMITTED, EditorialStatus.CHANGES_REQUESTED] } },
          data: { reviewerId: editorId },
        });
      }
      return updated;
    });
    await logActivity(req, {
      action: req.body.isActive === false ? "deactivate" : req.body.isActive === true ? "activate" : "update",
      entityType: "user",
      entityId: writer.id,
      entityLabel: writer.name,
      details: { fields: Object.keys(req.body) },
    });
    sendResponse(res, { message: "Writer updated", data: toWriter(writer) });
  }),
);

const setPasswordBody = z.object({ password: passwordSchema });

/** The editor hands writers their sign-in details, so they can also set a new password. */
WritersRoutes.post(
  "/:id/password",
  validateRequest({ params: idParams, body: setPasswordBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof setPasswordBody>>, res: Response) => {
    const writer = await findWriter(req, req.params.id);
    await prisma.$transaction([
      prisma.user.update({ where: { id: writer.id }, data: { password: await hashPassword(req.body.password) } }),
      prisma.session.updateMany({ where: { userId: writer.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    await logActivity(req, { action: "reset-password", entityType: "user", entityId: writer.id, entityLabel: writer.name });
    sendResponse(res, { message: "Password changed. The writer was signed out everywhere.", data: null });
  }),
);

// ─── Personal inbox for staff: /cms/inbox ────────────────────────────────────

export const InboxRoutes = Router();

InboxRoutes.get(
  "/",
  validateRequest({ query: notificationsQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const { items, meta, unread } = await editorial.listNotifications(
      requireUser(req).id,
      validatedQuery<z.infer<typeof notificationsQuery>>(req),
    );
    res.status(HttpStatus.OK).json({ success: true, message: "Inbox", data: items, meta, unread });
  }),
);

InboxRoutes.post(
  "/read",
  validateRequest({ body: readNotificationsBody }),
  catchAsync(async (req: Request<NoParams, unknown, z.infer<typeof readNotificationsBody>>, res: Response) => {
    const count = await editorial.markNotificationsRead(requireUser(req).id, req.body.ids);
    sendResponse(res, { message: "Marked as read", data: { count } });
  }),
);
