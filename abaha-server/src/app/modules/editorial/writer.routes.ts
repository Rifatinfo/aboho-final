import { randomBytes } from "node:crypto";
import { Router, type Request, type Response } from "express";
import type { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import { EditorialStatus, Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import { ROLE_LABELS, WRITER_CONTENT_TYPES } from "../../constants/permissions.js";
import { AppError } from "../../errors/app-error.js";
import { authenticate, authorize, requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { cmsRateLimiter } from "../../middlewares/rate-limit.js";
import { uploadImages, uploadSingleAudio } from "../../middlewares/upload.js";
import { type NoParams, validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { sendResponse } from "../../utils/send-response.js";
import { getContentTypeDef } from "../content/content-types.js";
import { contentService } from "../content/content.service.js";
import { createContentBodySchema } from "../content/content.validation.js";
import { mediaController } from "../media/media.controller.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";
import { mediaService } from "../media/media.service.js";
import { listMediaQuerySchema, mediaIdParamsSchema, uploadMediaBodySchema, type ListMediaQuery, type MediaIdParams } from "../media/media.validation.js";
import { logActivity } from "../../utils/activity-log.js";
import { userService } from "../user/user.service.js";
import * as editorial from "./editorial.service.js";
import {
  activityQuery,
  commentBody,
  commentParams,
  createWorkBody,
  idParams,
  listWorkQuery,
  noteBody,
  notificationsQuery,
  readNotificationsBody,
  resolveBody,
  revisionParams,
  writerSaveBody,
  type ListWorkQuery,
} from "./editorial.validation.js";

/**
 * The writer workspace API, mounted at /api/v1/writer. Only WRITER accounts get
 * in, and every piece is looked up through its writer, so a writer only ever
 * sees their own work.
 */
export const WriterRoutes = Router();
WriterRoutes.use(cmsRateLimiter, authenticate, authorize(Role.WRITER));

type Id = { id: string };
const params = validateRequest({ params: idParams });
const mine = (req: Request): Prisma.ContentWhereInput => ({ writerId: requireUser(req).id, editorialStatus: { not: null } });

/** The piece with everything the workspace screen shows, including what still blocks submission. */
async function workspace(id: string) {
  const [ws, readiness] = await Promise.all([editorial.loadWorkspace(id), contentService.readinessErrors(id)]);
  return { ...ws, readiness: readiness.filter((e) => !editorial.WRITER_OPTIONAL_FIELDS.includes(e.path)) };
}

// ─── Profile & setup ─────────────────────────────────────────────────────────

WriterRoutes.get(
  "/me",
  catchAsync(async (req: Request, res: Response) => {
    const me = requireUser(req);
    const [user, extra] = await Promise.all([
      userService.getUserById(me.id),
      prisma.user.findUnique({
        where: { id: me.id },
        select: { editor: { select: { id: true, name: true, email: true, isActive: true, avatar: { select: mediaRefSelect } } } },
      }),
    ]);
    const unread = await prisma.notification.count({ where: { recipientId: me.id, readAt: null } });
    sendResponse(res, {
      message: "Current writer",
      data: { ...user, roleLabel: ROLE_LABELS[user.role], permissions: [], editor: extra?.editor ? { ...extra.editor, avatar: toMediaRef(extra.editor.avatar) } : null, unreadNotifications: unread },
    });
  }),
);

/** The formats a writer can write and the categories to file them under. */
WriterRoutes.get(
  "/meta",
  catchAsync(async (_req: Request, res: Response) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        children: {
          where: { isActive: true },
          orderBy: [{ order: "asc" }, { name: "asc" }],
          select: { id: true, name: true, slug: true, children: { where: { isActive: true }, select: { id: true, name: true, slug: true } } },
        },
      },
    });
    sendResponse(res, {
      message: "Writer workspace setup",
      data: { types: WRITER_CONTENT_TYPES.map((t) => getContentTypeDef(t)), categories },
    });
  }),
);

// ─── Dashboard ───────────────────────────────────────────────────────────────

WriterRoutes.get(
  "/dashboard",
  catchAsync(async (req: Request, res: Response) => {
    const me = requireUser(req);
    const base = mine(req);
    const writerLogs: Prisma.ActivityLogWhereInput = { details: { path: ["writerId"], equals: me.id } };
    const [stats, drafts, awaiting, returned, recentlyApproved, history, activity, weekly, approvedTimes] = await Promise.all([
      editorial.workStats(base),
      prisma.content.findMany({
        where: { ...base, editorialStatus: EditorialStatus.WRITING },
        select: editorial.editorialSummarySelect,
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
      prisma.content.findMany({
        where: { ...base, editorialStatus: { in: editorial.AWAITING_EDITOR } },
        select: editorial.editorialSummarySelect,
        orderBy: { submittedAt: "desc" },
        take: 6,
      }),
      prisma.content.findMany({
        where: { ...base, editorialStatus: EditorialStatus.CHANGES_REQUESTED },
        select: editorial.editorialSummarySelect,
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
      prisma.content.findMany({
        where: { ...base, editorialStatus: EditorialStatus.APPROVED },
        select: editorial.editorialSummarySelect,
        orderBy: { approvedAt: "desc" },
        take: 5,
      }),
      editorial.writerActivity(me.id, { page: 1, limit: 12 }, ["submit", "resubmit", "withdraw", "review-start", "request-changes", "approve"]),
      editorial.writerActivity(me.id, { page: 1, limit: 12 }),
      editorial.weeklyFlow(writerLogs),
      prisma.content.findMany({
        where: { ...base, editorialStatus: EditorialStatus.APPROVED, submittedAt: { not: null }, approvedAt: { not: null } },
        select: { submittedAt: true, approvedAt: true, submissionCount: true },
        orderBy: { approvedAt: "desc" },
        take: 50,
      }),
    ]);
    const hours = approvedTimes.map((c) => (c.approvedAt!.getTime() - c.submittedAt!.getTime()) / 3_600_000);
    const firstTime = approvedTimes.filter((c) => c.submissionCount <= 1).length;
    sendResponse(res, {
      message: "Writer dashboard",
      data: {
        stats,
        insights: {
          averageReviewHours: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null,
          firstTimeApprovalRate: approvedTimes.length ? Math.round((firstTime / approvedTimes.length) * 100) : null,
        },
        drafts: drafts.map(editorial.toEditorialSummary),
        awaiting: awaiting.map(editorial.toEditorialSummary),
        returned: returned.map(editorial.toEditorialSummary),
        approved: recentlyApproved.map(editorial.toEditorialSummary),
        history: history.items,
        activity: activity.items,
        weekly,
      },
    });
  }),
);

WriterRoutes.get(
  "/activity",
  validateRequest({ query: activityQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const { items, meta } = await editorial.writerActivity(requireUser(req).id, validatedQuery<z.infer<typeof activityQuery>>(req));
    sendResponse(res, { message: "Activity", data: items, meta });
  }),
);

// ─── Content ─────────────────────────────────────────────────────────────────

WriterRoutes.get(
  "/content",
  validateRequest({ query: listWorkQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const { items, meta, counts } = await editorial.listWork(mine(req), { ...validatedQuery<ListWorkQuery>(req), writerId: undefined });
    res.status(HttpStatus.OK).json({ success: true, message: "Your content", data: items, meta, counts });
  }),
);

WriterRoutes.post(
  "/content",
  validateRequest({ body: createWorkBody }),
  catchAsync(async (req: Request<NoParams, unknown, z.infer<typeof createWorkBody>>, res: Response) => {
    const me = requireUser(req);
    const writer = await prisma.user.findUnique({ where: { id: me.id }, select: { editorId: true } });
    const def = getContentTypeDef(req.body.type);
    // A placeholder slug until the piece has a title; it is replaced on submission.
    const slug = `draft-${randomBytes(6).toString("hex")}`;
    const created = await contentService.createContent(
      {
        type: req.body.type,
        title: req.body.title,
        slug,
        intent: "save",
        ...((def.core.author === "text" || def.core.author === "either") && { authorName: me.name ?? null }),
      },
      me,
    );
    await prisma.content.update({
      where: { id: created.id },
      data: { editorialStatus: EditorialStatus.WRITING, writerId: me.id, reviewerId: writer?.editorId ?? null },
    });
    await editorial.logEditorial(req, "write", { id: created.id, title: created.title, writerId: me.id }, { type: req.body.type });
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Draft started", data: { id: created.id } });
  }),
);

WriterRoutes.get(
  "/content/:id",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    await editorial.findForWriter(req.params.id, requireUser(req));
    sendResponse(res, { message: "Content", data: await workspace(req.params.id) });
  }),
);

WriterRoutes.patch(
  "/content/:id",
  validateRequest({ params: idParams, body: writerSaveBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof writerSaveBody>>, res: Response) => {
    const me = requireUser(req);
    const record = await editorial.findForWriter(req.params.id, me);
    editorial.assertStatus(
      record,
      editorial.WRITER_EDITABLE,
      record.editorialStatus === EditorialStatus.APPROVED
        ? "This piece is approved. Ask your editor if it needs more changes."
        : "This piece is with your editor. Withdraw it to keep editing.",
    );
    const saved = await editorial.saveWork(record, req.body, me);
    if (req.body.snapshot === "manual") await editorial.logEditorial(req, "save-version", record, { note: req.body.note ?? null });
    sendResponse(res, { message: "Saved", data: saved });
  }),
);

WriterRoutes.delete(
  "/content/:id",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    const record = await editorial.findForWriter(req.params.id, requireUser(req));
    // Once an editor has seen a piece, it stays on record.
    if (record.submissionCount > 0) throw AppError.conflict("Submitted pieces can't be deleted. Ask your editor to archive it.");
    await prisma.content.delete({ where: { id: record.id } });
    await editorial.logEditorial(req, "delete", record);
    sendResponse(res, { message: "Draft deleted", data: null });
  }),
);

WriterRoutes.post(
  "/content/:id/submit",
  validateRequest({ params: idParams, body: noteBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof noteBody>>, res: Response) => {
    await editorial.submit(req, req.params.id, requireUser(req), req.body.note);
    sendResponse(res, { message: "Sent to your editor", data: await workspace(req.params.id) });
  }),
);

WriterRoutes.post(
  "/content/:id/withdraw",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    await editorial.withdraw(req, req.params.id, requireUser(req));
    sendResponse(res, { message: "Withdrawn. You can edit it again.", data: await workspace(req.params.id) });
  }),
);

/** Renders unsaved changes as the public page would, for the preview pane. */
WriterRoutes.post(
  "/content/:id/preview",
  validateRequest({ params: idParams, body: createContentBodySchema.omit({ placements: true, interactive: true }) }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof createContentBodySchema>>, res: Response) => {
    await editorial.findForWriter(req.params.id, requireUser(req));
    sendResponse(res, { message: "Preview ready", data: await contentService.createPreview({ ...req.body, id: req.params.id }, requireUser(req)) });
  }),
);

// ─── History ─────────────────────────────────────────────────────────────────

WriterRoutes.get(
  "/content/:id/revisions",
  params,
  catchAsync(async (req: Request<Id>, res: Response) => {
    await editorial.findForWriter(req.params.id, requireUser(req));
    sendResponse(res, { message: "Versions", data: await editorial.loadRevisions(req.params.id) });
  }),
);

WriterRoutes.get(
  "/content/:id/revisions/:revisionId",
  validateRequest({ params: revisionParams }),
  catchAsync(async (req: Request<{ id: string; revisionId: string }>, res: Response) => {
    await editorial.findForWriter(req.params.id, requireUser(req));
    sendResponse(res, { message: "Version", data: await editorial.getRevision(req.params.id, req.params.revisionId) });
  }),
);

WriterRoutes.post(
  "/content/:id/revisions/:revisionId/restore",
  validateRequest({ params: revisionParams }),
  catchAsync(async (req: Request<{ id: string; revisionId: string }>, res: Response) => {
    const me = requireUser(req);
    const record = await editorial.findForWriter(req.params.id, me);
    editorial.assertStatus(record, editorial.WRITER_EDITABLE, "Withdraw the piece from review before restoring a version.");
    const number = await editorial.restoreRevision(req, record, req.params.revisionId, me);
    sendResponse(res, { message: `Version ${number} restored`, data: await workspace(req.params.id) });
  }),
);

// ─── Conversation with the editor ────────────────────────────────────────────

WriterRoutes.post(
  "/content/:id/comments",
  validateRequest({ params: idParams, body: commentBody }),
  catchAsync(async (req: Request<Id, unknown, z.infer<typeof commentBody>>, res: Response) => {
    const me = requireUser(req);
    const record = await editorial.findForWriter(req.params.id, me);
    await editorial.addComment(req, record, me, req.body);
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Comment added", data: await editorial.loadThreads(record.id) });
  }),
);

WriterRoutes.post(
  "/content/:id/comments/:commentId/resolve",
  validateRequest({ params: commentParams, body: resolveBody }),
  catchAsync(async (req: Request<{ id: string; commentId: string }, unknown, z.infer<typeof resolveBody>>, res: Response) => {
    const me = requireUser(req);
    await editorial.findForWriter(req.params.id, me);
    await editorial.setResolved(req.params.commentId, { id: req.params.id, writerId: me.id }, me, req.body.resolved);
    sendResponse(res, { message: req.body.resolved ? "Marked as done" : "Reopened", data: await editorial.loadThreads(req.params.id) });
  }),
);

// ─── Notifications ───────────────────────────────────────────────────────────

WriterRoutes.get(
  "/notifications",
  validateRequest({ query: notificationsQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const { items, meta, unread } = await editorial.listNotifications(
      requireUser(req).id,
      validatedQuery<z.infer<typeof notificationsQuery>>(req),
    );
    res.status(HttpStatus.OK).json({ success: true, message: "Notifications", data: items, meta, unread });
  }),
);

WriterRoutes.post(
  "/notifications/read",
  validateRequest({ body: readNotificationsBody }),
  catchAsync(async (req: Request<NoParams, unknown, z.infer<typeof readNotificationsBody>>, res: Response) => {
    const count = await editorial.markNotificationsRead(requireUser(req).id, req.body.ids);
    sendResponse(res, { message: "Marked as read", data: { count } });
  }),
);

// ─── Media: a writer's own uploads ───────────────────────────────────────────

WriterRoutes.get(
  "/media",
  validateRequest({ query: listMediaQuerySchema }),
  catchAsync(async (req: Request, res: Response) => {
    const { items, meta } = await mediaService.listMedia(validatedQuery<ListMediaQuery>(req), requireUser(req).id);
    sendResponse(res, { message: "Media retrieved", data: items, meta });
  }),
);
WriterRoutes.get(
  "/media/folders",
  catchAsync(async (req: Request, res: Response) => {
    sendResponse(res, { message: "Folders retrieved", data: await mediaService.listFolders(requireUser(req).id) });
  }),
);
WriterRoutes.post("/media", uploadImages("images"), validateRequest({ body: uploadMediaBodySchema }), mediaController.upload);
WriterRoutes.post("/media/audio", uploadSingleAudio("audio"), mediaController.uploadAudio);
// A writer deletes their own uploads, and only once nothing uses them (never "delete anyway").
WriterRoutes.delete(
  "/media/:id",
  validateRequest({ params: mediaIdParamsSchema }),
  catchAsync(async (req: Request<MediaIdParams>, res: Response) => {
    const removed = await mediaService.deleteMedia(req.params.id, false, requireUser(req).id, false);
    await logActivity(req, { action: "delete", entityType: "media", entityId: req.params.id, entityLabel: removed.name });
    sendResponse(res, { message: "Image deleted", data: null });
  }),
);

