import type { Request } from "express";
import type { Prisma } from "../../../generated/prisma/client.js";
import { ChatMessageKind, CommentKind, ContentStatus, EditorialStatus, RevisionReason, Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { ROLE_LABELS } from "../../constants/permissions.js";
import { AppError } from "../../errors/app-error.js";
import type { AuthUser } from "../../types/auth.types.js";
import { logActivity } from "../../utils/activity-log.js";
import { asJson, jsonObject } from "../../utils/json.js";
import { buildPaginationMeta, getPaginationArgs } from "../../utils/pagination.js";
import { uniqueSlug } from "../../utils/slug.js";
import { docPlainText, toDoc } from "../content/content-doc.js";
import { contentService } from "../content/content.service.js";
import type { UpdateContentBody } from "../content/content.validation.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";
import { getContentTypeDef } from "../content/content-types.js";
import { postWorkflowMessage, refreshRequestCards } from "../chat/chat.service.js";
import type { ListWorkQuery, SaveWorkBody } from "./editorial.validation.js";

// ─── Status rules ────────────────────────────────────────────────────────────

/** The writer may change the text while drafting, or after the editor sent it back. */
export const WRITER_EDITABLE: EditorialStatus[] = [EditorialStatus.WRITING, EditorialStatus.CHANGES_REQUESTED];
/** What the editor acts on. */
export const AWAITING_EDITOR: EditorialStatus[] = [EditorialStatus.SUBMITTED, EditorialStatus.IN_REVIEW];
/**
 * Publishing requirements a writer doesn't have to meet before submitting: the author profile and
 * the featured image are the editor's to settle (the review screen still lists them before publishing).
 */
export const WRITER_OPTIONAL_FIELDS = ["authorId", "featuredImageId"];

export const STATUS_LABELS: Record<EditorialStatus, string> = {
  WRITING: "Draft",
  SUBMITTED: "Submitted",
  IN_REVIEW: "In review",
  CHANGES_REQUESTED: "Changes requested",
  APPROVED: "Approved",
};

/** Autosaves and editor edits within this window update one history entry instead of adding many. */
const COALESCE_MS = 10 * 60 * 1000;

const isAdmin = (user: AuthUser) => user.role === Role.ADMIN;

// ─── Words ───────────────────────────────────────────────────────────────────

const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Words in what the reader reads: the body, plus the text fields of formats without one. */
export function countWords(record: { body: unknown; excerpt: string | null; description: string | null; data: unknown }): number {
  const parts = [docPlainText(toDoc(record.body)), record.description ?? ""];
  const collect = (value: unknown) => {
    if (typeof value === "string") parts.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  };
  collect(jsonObject(record.data));
  return words(parts.join(" "));
}

// ─── Snapshots & revisions ───────────────────────────────────────────────────

const SNAPSHOT_FIELDS = [
  "title",
  "slug",
  "subtitle",
  "excerpt",
  "description",
  "body",
  "subtype",
  "data",
  "categoryId",
  "subcategoryId",
  "authorName",
  "featuredImageId",
  "featuredImageAlt",
  "featuredImageCaption",
  "tags",
  "seo",
] as const;

type SnapshotField = (typeof SNAPSHOT_FIELDS)[number];
export type Snapshot = Partial<Record<SnapshotField, unknown>>;

const snapshotSelect = Object.fromEntries(SNAPSHOT_FIELDS.map((f) => [f, true])) as Record<SnapshotField, true>;

async function takeSnapshot(contentId: string) {
  const record = await prisma.content.findUnique({ where: { id: contentId }, select: { ...snapshotSelect, wordCount: true } });
  if (!record) throw AppError.notFound("Content not found");
  const { wordCount, ...snapshot } = record;
  return { snapshot: snapshot as Snapshot, title: record.title, wordCount };
}

/**
 * Adds a version to the item's history. Autosaves (and an editor's live edits)
 * by the same person within ten minutes refresh the latest entry instead, so the
 * history reads as sessions of work rather than one row per keystroke pause.
 * Returns whether a new entry was created.
 */
export async function recordRevision(contentId: string, reason: RevisionReason, actor: AuthUser, note?: string | null): Promise<boolean> {
  const { snapshot, title, wordCount } = await takeSnapshot(contentId);
  const latest = await prisma.contentRevision.findFirst({ where: { contentId }, orderBy: { number: "desc" } });
  const coalescable = reason === RevisionReason.AUTOSAVE || reason === RevisionReason.EDITOR_EDIT;
  if (
    coalescable &&
    latest &&
    latest.reason === reason &&
    latest.authorId === actor.id &&
    Date.now() - latest.createdAt.getTime() < COALESCE_MS
  ) {
    await prisma.contentRevision.update({ where: { id: latest.id }, data: { snapshot: asJson(snapshot), title, wordCount } });
    return false;
  }
  // Two saves racing for the same number: the unique index rejects one; retry once.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const last = attempt === 0 ? latest : await prisma.contentRevision.findFirst({ where: { contentId }, orderBy: { number: "desc" } });
    try {
      await prisma.contentRevision.create({
        data: {
          contentId,
          number: (last?.number ?? 0) + 1,
          reason,
          note: note?.slice(0, 300) || null,
          snapshot: asJson(snapshot),
          title,
          wordCount,
          authorId: actor.id,
          authorName: actor.name?.slice(0, 100) ?? null,
        },
      });
      return true;
    } catch (error) {
      if (attempt === 1 || (error as { code?: string }).code !== "P2002") throw error;
    }
  }
  return true;
}

/** A stored version as an update body (what "restore" writes back). */
export function snapshotToBody(snapshot: Snapshot): UpdateContentBody {
  const s = snapshot as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v : null);
  return {
    title: typeof s.title === "string" && s.title.trim() ? s.title : "Untitled",
    ...(typeof s.slug === "string" && { slug: s.slug }),
    subtitle: text(s.subtitle),
    excerpt: text(s.excerpt),
    description: text(s.description),
    body: toDoc(s.body),
    subtype: text(s.subtype),
    data: jsonObject(s.data),
    categoryId: text(s.categoryId),
    subcategoryId: text(s.subcategoryId),
    authorName: text(s.authorName),
    featuredImageId: text(s.featuredImageId),
    featuredImageAlt: text(s.featuredImageAlt),
    featuredImageCaption: text(s.featuredImageCaption),
    tags: Array.isArray(s.tags) ? s.tags.filter((t): t is string => typeof t === "string") : [],
    seo: s.seo && typeof s.seo === "object" ? (s.seo as UpdateContentBody["seo"]) : null,
    intent: "save",
  };
}

// ─── Notifications & activity ────────────────────────────────────────────────

export interface NotifyInput {
  type: string;
  title: string;
  message?: string | null;
  contentId?: string | null;
}

export async function notify(recipientIds: (string | null | undefined)[], input: NotifyInput, actor: AuthUser | null) {
  const ids = [...new Set(recipientIds.filter((id): id is string => Boolean(id) && id !== actor?.id))];
  if (!ids.length) return;
  await prisma.notification.createMany({
    data: ids.map((recipientId) => ({
      recipientId,
      actorId: actor?.id ?? null,
      actorName: actor?.name?.slice(0, 100) ?? null,
      type: input.type,
      title: input.title.slice(0, 300),
      message: input.message?.slice(0, 1000) ?? null,
      contentId: input.contentId ?? null,
    })),
  });
}

/** Activity entries about a writer's piece carry the writer, so their history can be listed. */
export function logEditorial(
  req: Request,
  action: string,
  content: { id: string; title: string; writerId: string | null },
  details: Record<string, unknown> = {},
) {
  return logActivity(req, {
    action,
    entityType: "content",
    entityId: content.id,
    entityLabel: content.title || "Untitled",
    details: asJson({ writerId: content.writerId, ...details }),
  });
}

// ─── Lists ───────────────────────────────────────────────────────────────────

export const editorialSummarySelect = {
  id: true,
  type: true,
  title: true,
  slug: true,
  status: true,
  editorialStatus: true,
  wordCount: true,
  submissionCount: true,
  submittedAt: true,
  reviewStartedAt: true,
  approvedAt: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
  featuredImage: { select: mediaRefSelect },
  writer: { select: { id: true, name: true, email: true } },
  reviewer: { select: { id: true, name: true } },
  _count: { select: { comments: { where: { resolvedAt: null, kind: CommentKind.REVISION_REQUEST } } } },
} satisfies Prisma.ContentSelect;

export function toEditorialSummary(record: Prisma.ContentGetPayload<{ select: typeof editorialSummarySelect }>) {
  const { _count, featuredImage, ...rest } = record;
  const def = getContentTypeDef(record.type);
  return {
    ...rest,
    typeLabel: def.label,
    typeLabelBn: def.labelBn,
    statusLabel: record.editorialStatus ? STATUS_LABELS[record.editorialStatus] : null,
    image: toMediaRef(featuredImage),
    openRequests: _count.comments,
  };
}

/** The pieces an editor may review: their writers' (admins see every writer's). */
export function reviewScope(user: AuthUser): Prisma.ContentWhereInput {
  const inWorkflow: Prisma.ContentWhereInput = { editorialStatus: { not: null } };
  if (isAdmin(user)) return inWorkflow;
  return { ...inWorkflow, OR: [{ reviewerId: user.id }, { writer: { editorId: user.id } }] };
}

/** Writers an editor manages (admins: all writers). */
export function writerScope(user: AuthUser): Prisma.UserWhereInput {
  return isAdmin(user) ? { role: Role.WRITER } : { role: Role.WRITER, editorId: user.id };
}

// ─── Loading a piece ─────────────────────────────────────────────────────────

const workflowSelect = {
  id: true,
  title: true,
  slug: true,
  type: true,
  status: true,
  editorialStatus: true,
  writerId: true,
  reviewerId: true,
  submissionCount: true,
  writer: { select: { id: true, name: true, email: true, editorId: true } },
} satisfies Prisma.ContentSelect;

export type WorkflowRecord = Prisma.ContentGetPayload<{ select: typeof workflowSelect }>;

export async function findForWriter(id: string, user: AuthUser): Promise<WorkflowRecord> {
  const record = await prisma.content.findUnique({ where: { id }, select: workflowSelect });
  // Someone else's piece looks the same as a missing one.
  if (!record || record.writerId !== user.id || !record.editorialStatus) throw AppError.notFound("Content not found");
  return record;
}

/** Work the writer has sent at least once; drafts that never left the writer stay private. */
export const SENT_TO_EDITOR: Prisma.ContentWhereInput = {
  OR: [{ submissionCount: { gt: 0 } }, { editorialStatus: { not: EditorialStatus.WRITING } }],
};

export async function findForEditor(id: string, user: AuthUser): Promise<WorkflowRecord> {
  const record = await prisma.content.findFirst({ where: { AND: [{ id }, reviewScope(user), SENT_TO_EDITOR] }, select: workflowSelect });
  if (!record) throw AppError.notFound("This piece is not in your review queue");
  return record;
}

export function assertStatus(record: WorkflowRecord, allowed: EditorialStatus[], message: string) {
  if (!record.editorialStatus || !allowed.includes(record.editorialStatus)) throw AppError.conflict(message);
}

const commentInclude = {
  author: { select: { id: true, name: true, avatar: { select: mediaRefSelect } } },
  resolvedBy: { select: { id: true, name: true } },
} satisfies Prisma.EditorialCommentInclude;

type CommentRecord = Prisma.EditorialCommentGetPayload<{ include: typeof commentInclude }>;

function toComment(c: CommentRecord) {
  return {
    id: c.id,
    kind: c.kind,
    message: c.message,
    quote: c.quote,
    parentId: c.parentId,
    round: c.round,
    authorId: c.authorId,
    authorName: c.author?.name ?? c.authorName,
    authorRole: c.authorRole,
    authorAvatar: toMediaRef(c.author?.avatar ?? null),
    resolvedAt: c.resolvedAt,
    resolvedBy: c.resolvedBy,
    createdAt: c.createdAt,
  };
}

/** Comments as threads: each root with its replies, newest thread first. */
export async function loadThreads(contentId: string) {
  const all = await prisma.editorialComment.findMany({ where: { contentId }, include: commentInclude, orderBy: { createdAt: "asc" } });
  const roots = all.filter((c) => !c.parentId);
  return roots
    .map((root) => ({ ...toComment(root), replies: all.filter((c) => c.parentId === root.id).map(toComment) }))
    .reverse();
}

export async function loadRevisions(contentId: string) {
  return prisma.contentRevision.findMany({
    where: { contentId },
    orderBy: { number: "desc" },
    select: { id: true, number: true, reason: true, note: true, title: true, wordCount: true, authorId: true, authorName: true, createdAt: true, updatedAt: true },
  });
}

export async function loadHistory(contentId: string) {
  return prisma.activityLog.findMany({
    where: { entityType: "content", entityId: contentId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, action: true, userId: true, userName: true, details: true, createdAt: true },
  });
}

/** Everything the writing/review screen needs about one piece. */
export async function loadWorkspace(id: string) {
  const [content, threads, revisions, history, meta] = await Promise.all([
    contentService.getContent(id),
    loadThreads(id),
    loadRevisions(id),
    loadHistory(id),
    prisma.content.findUnique({
      where: { id },
      select: {
        editorialStatus: true,
        wordCount: true,
        submissionCount: true,
        submittedAt: true,
        reviewStartedAt: true,
        approvedAt: true,
        writer: { select: { id: true, name: true, email: true, editor: { select: { id: true, name: true } } } },
        reviewer: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);
  const { preview: _preview, placements: _placements, ...rest } = content;
  return {
    content: rest,
    workflow: { ...meta!, statusLabel: meta?.editorialStatus ? STATUS_LABELS[meta.editorialStatus] : null },
    threads,
    revisions,
    history,
  };
}

// ─── Writer actions ──────────────────────────────────────────────────────────

/** Drafts made before a title existed get a placeholder slug; give them a real one on submission. */
async function settleSlug(id: string) {
  const record = await prisma.content.findUnique({ where: { id }, select: { slug: true, title: true } });
  if (!record || !/^draft-[a-z0-9]+$/.test(record.slug) || !record.title.trim()) return;
  const slug = await uniqueSlug(record.title, async (s) =>
    Boolean(await prisma.content.findFirst({ where: { slug: s, NOT: { id } }, select: { id: true } })),
  );
  await prisma.content.update({ where: { id }, data: { slug } });
}

export async function refreshWordCount(id: string) {
  const record = await prisma.content.findUnique({ where: { id }, select: { body: true, excerpt: true, description: true, data: true } });
  if (record) await prisma.content.update({ where: { id }, data: { wordCount: countWords(record) } });
}

export async function submit(req: Request, id: string, user: AuthUser, note?: string | null) {
  const record = await findForWriter(id, user);
  assertStatus(record, WRITER_EDITABLE, "This piece is already with your editor");
  const editorId = record.writer?.editorId;
  if (!editorId) throw AppError.badRequest("You don't have an editor assigned yet. Ask an editor to add you to their team.");
  const editor = await prisma.user.findUnique({ where: { id: editorId }, select: { isActive: true } });
  if (!editor?.isActive) throw AppError.badRequest("Your editor's account is inactive. Ask an admin to assign you a new editor.");

  // Same requirements as publishing, except what the editor settles (author profile, featured image).
  const problems = (await contentService.readinessErrors(id)).filter((e) => !WRITER_OPTIONAL_FIELDS.includes(e.path));
  if (problems.length) throw AppError.badRequest("Complete the required fields before submitting", problems);

  await settleSlug(id);
  const resubmission = record.editorialStatus === EditorialStatus.CHANGES_REQUESTED || record.submissionCount > 0;
  const round = record.submissionCount + 1;
  await prisma.$transaction(async (tx) => {
    await tx.content.update({
      where: { id },
      data: {
        editorialStatus: EditorialStatus.SUBMITTED,
        reviewerId: editorId,
        submittedAt: new Date(),
        reviewStartedAt: null,
        approvedAt: null,
        submissionCount: round,
        updatedById: user.id,
      },
    });
    if (note?.trim()) {
      await tx.editorialComment.create({
        data: {
          contentId: id,
          kind: CommentKind.NOTE,
          message: note.trim(),
          round,
          authorId: user.id,
          authorName: user.name ?? "Writer",
          authorRole: ROLE_LABELS[user.role],
        },
      });
    }
  });
  await recordRevision(id, RevisionReason.SUBMITTED, user, resubmission ? `Resubmission ${round}` : "First submission");
  await notify(
    [editorId],
    {
      type: resubmission ? "resubmitted" : "submitted",
      title: resubmission ? `${user.name} resubmitted “${record.title}”` : `${user.name} submitted “${record.title}”`,
      message: note?.trim() || null,
      contentId: id,
    },
    user,
  );
  await logEditorial(req, resubmission ? "resubmit" : "submit", record, { round });
  await postWorkflowMessage({ writerId: user.id, staffId: editorId, sender: user, kind: ChatMessageKind.SUBMISSION, body: note?.trim() ?? "", contentId: id });
}

/**
 * The writer takes a piece back from the editor to keep editing it: allowed until the editor
 * approves it (submitted or in review). The editor is told, and their own saves are refused
 * until the writer resubmits.
 */
export async function withdraw(req: Request, id: string, user: AuthUser) {
  const record = await findForWriter(id, user);
  assertStatus(
    record,
    AWAITING_EDITOR,
    record.editorialStatus === EditorialStatus.APPROVED ? "Your editor has approved this piece, so it can't be edited any more" : "This piece isn't with your editor",
  );
  const wasInReview = record.editorialStatus === EditorialStatus.IN_REVIEW;
  await prisma.content.update({
    where: { id },
    // Back to where it was before the submission.
    data: {
      editorialStatus: record.submissionCount > 1 ? EditorialStatus.CHANGES_REQUESTED : EditorialStatus.WRITING,
      submittedAt: null,
      reviewStartedAt: null,
      updatedById: user.id,
    },
  });
  await notify(
    [record.reviewerId],
    { type: "withdrawn", title: wasInReview ? `${user.name} took “${record.title}” back to edit` : `${user.name} withdrew “${record.title}”`, contentId: id },
    user,
  );
  await logEditorial(req, "withdraw", record);
  if (record.reviewerId) {
    await postWorkflowMessage({
      writerId: user.id,
      staffId: record.reviewerId,
      sender: user,
      kind: ChatMessageKind.TEXT,
      body: "I took this piece back to make more changes. I'll resubmit it when it's ready.",
      contentId: id,
    });
  }
}

// ─── Editor actions ──────────────────────────────────────────────────────────

export async function startReview(req: Request, id: string, user: AuthUser) {
  const record = await findForEditor(id, user);
  if (record.editorialStatus !== EditorialStatus.SUBMITTED) return false;
  await prisma.content.update({
    where: { id },
    data: { editorialStatus: EditorialStatus.IN_REVIEW, reviewStartedAt: new Date(), reviewerId: user.id },
  });
  await notify([record.writerId], { type: "review-started", title: `${user.name} started reviewing “${record.title}”`, contentId: id }, user);
  await logEditorial(req, "review-start", record, { round: record.submissionCount });
  return true;
}

export async function requestChanges(req: Request, id: string, user: AuthUser, message: string, quote?: string | null) {
  const record = await findForEditor(id, user);
  assertStatus(record, AWAITING_EDITOR, "Only submitted pieces can be sent back");
  const [, request] = await prisma.$transaction([
    prisma.content.update({ where: { id }, data: { editorialStatus: EditorialStatus.CHANGES_REQUESTED, reviewerId: user.id, updatedById: user.id } }),
    prisma.editorialComment.create({
      data: {
        contentId: id,
        kind: CommentKind.REVISION_REQUEST,
        message,
        quote: quote ?? null,
        round: record.submissionCount,
        authorId: user.id,
        authorName: user.name ?? "Editor",
        authorRole: ROLE_LABELS[user.role],
      },
    }),
  ]);
  await notify(
    [record.writerId],
    { type: "changes-requested", title: `${user.name} asked for changes to “${record.title}”`, message, contentId: id },
    user,
  );
  await logEditorial(req, "request-changes", record, { round: record.submissionCount });
  await postWorkflowMessage({
    writerId: record.writerId,
    staffId: user.id,
    sender: user,
    kind: ChatMessageKind.REVISION_REQUEST,
    body: message,
    quote,
    contentId: id,
    commentId: request.id,
  });
}

export async function approve(req: Request, id: string, user: AuthUser, message?: string | null) {
  const record = await findForEditor(id, user);
  assertStatus(record, AWAITING_EDITOR, "Only submitted pieces can be approved");
  const approvalNote = await prisma.$transaction(async (tx) => {
    await tx.content.update({
      where: { id },
      data: { editorialStatus: EditorialStatus.APPROVED, approvedAt: new Date(), reviewerId: user.id, updatedById: user.id },
    });
    // Feedback that was waiting on this round is settled by the approval.
    await tx.editorialComment.updateMany({
      where: { contentId: id, resolvedAt: null, parentId: null, kind: { in: [CommentKind.REVISION_REQUEST, CommentKind.FEEDBACK] } },
      data: { resolvedAt: new Date(), resolvedById: user.id },
    });
    if (message?.trim()) {
      return tx.editorialComment.create({
        data: {
          contentId: id,
          kind: CommentKind.APPROVAL,
          message: message.trim(),
          round: record.submissionCount,
          authorId: user.id,
          authorName: user.name ?? "Editor",
          authorRole: ROLE_LABELS[user.role],
          resolvedAt: new Date(),
          resolvedById: user.id,
        },
      });
    }
    return null;
  });
  await recordRevision(id, RevisionReason.APPROVED, user, "Approved version");
  await notify(
    [record.writerId],
    { type: "approved", title: `${user.name} approved “${record.title}”`, message: message?.trim() || null, contentId: id },
    user,
  );
  await logEditorial(req, "approve", record, { round: record.submissionCount });
  await postWorkflowMessage({
    writerId: record.writerId,
    staffId: user.id,
    sender: user,
    kind: ChatMessageKind.APPROVAL,
    body: message?.trim() ?? "",
    contentId: id,
    commentId: approvalNote?.id,
  });
}

// ─── Shared actions ──────────────────────────────────────────────────────────

export async function addComment(
  req: Request,
  record: WorkflowRecord,
  user: AuthUser,
  input: { message: string; quote?: string | null; parentId?: string | null },
) {
  const isWriter = user.role === Role.WRITER;
  if (input.parentId) {
    const parent = await prisma.editorialComment.findUnique({ where: { id: input.parentId }, select: { contentId: true, parentId: true } });
    if (!parent || parent.contentId !== record.id) throw AppError.badRequest("That comment is not on this piece");
    // Replies stay one level deep.
    if (parent.parentId) input.parentId = parent.parentId;
  }
  const comment = await prisma.editorialComment.create({
    data: {
      contentId: record.id,
      kind: input.parentId ? CommentKind.REPLY : isWriter ? CommentKind.NOTE : CommentKind.FEEDBACK,
      message: input.message,
      quote: input.quote ?? null,
      parentId: input.parentId ?? null,
      round: record.submissionCount,
      authorId: user.id,
      authorName: user.name ?? (isWriter ? "Writer" : "Editor"),
      authorRole: ROLE_LABELS[user.role],
    },
  });
  const recipient = isWriter ? (record.reviewerId ?? record.writer?.editorId) : record.writerId;
  await notify(
    [recipient],
    {
      type: "comment",
      title: input.parentId ? `${user.name} replied on “${record.title}”` : `${user.name} commented on “${record.title}”`,
      message: input.message,
      contentId: record.id,
    },
    user,
  );
  await logEditorial(req, "comment", record, { commentId: comment.id });
  return comment;
}

export async function setResolved(commentId: string, contentScope: Prisma.ContentWhereInput, user: AuthUser, resolved: boolean) {
  const comment = await prisma.editorialComment.findFirst({ where: { id: commentId, content: contentScope }, select: { id: true } });
  if (!comment) throw AppError.notFound("Comment not found");
  await prisma.editorialComment.update({
    where: { id: commentId },
    data: resolved ? { resolvedAt: new Date(), resolvedById: user.id } : { resolvedAt: null, resolvedById: null },
  });
  await refreshRequestCards(commentId);
}

export async function getRevision(contentId: string, revisionId: string) {
  const revision = await prisma.contentRevision.findFirst({ where: { id: revisionId, contentId } });
  if (!revision) throw AppError.notFound("Version not found");
  const snapshot = jsonObject(revision.snapshot);
  const image = typeof snapshot.featuredImageId === "string"
    ? await prisma.image.findUnique({ where: { id: snapshot.featuredImageId }, select: mediaRefSelect })
    : null;
  return { ...revision, snapshot, featuredImage: toMediaRef(image) };
}

export async function restoreRevision(req: Request, record: WorkflowRecord, revisionId: string, user: AuthUser) {
  const revision = await getRevision(record.id, revisionId);
  await contentService.updateContent(record.id, snapshotToBody(revision.snapshot as Snapshot), user);
  await refreshWordCount(record.id);
  await recordRevision(record.id, RevisionReason.RESTORED, user, `Restored version ${revision.number}`);
  await logEditorial(req, "restore-version", record, { version: revision.number });
  return revision.number;
}


// ─── Lists, stats, saving ────────────────────────────────────────────────────

const OPEN_STATUSES: EditorialStatus[] = WRITER_EDITABLE;

export function workWhere(base: Prisma.ContentWhereInput, query: ListWorkQuery): Prisma.ContentWhereInput {
  const status: Prisma.ContentWhereInput | null =
    query.status === "PUBLISHED"
      ? { editorialStatus: EditorialStatus.APPROVED, status: ContentStatus.PUBLISHED }
      : query.status === "OPEN"
        ? { editorialStatus: { in: OPEN_STATUSES } }
        : query.status === "PENDING"
          ? { editorialStatus: { in: AWAITING_EDITOR } }
        : query.status
          ? { editorialStatus: query.status as EditorialStatus }
          : null;
  return {
    AND: [
      base,
      ...(status ? [status] : []),
      ...(query.type ? [{ type: query.type }] : []),
      ...(query.writerId ? [{ writerId: query.writerId }] : []),
      ...(query.search
        ? [{ OR: [{ title: { contains: query.search, mode: "insensitive" as const } }, { slug: { contains: query.search } }] }]
        : []),
    ],
  };
}

export async function listWork(base: Prisma.ContentWhereInput, query: ListWorkQuery) {
  const where = workWhere(base, query);
  const orderBy: Prisma.ContentOrderByWithRelationInput =
    query.sortBy === "submittedAt" ? { submittedAt: { sort: query.sortOrder, nulls: "last" } } : { [query.sortBy]: query.sortOrder };
  const [items, total] = await prisma.$transaction([
    prisma.content.findMany({ where, select: editorialSummarySelect, orderBy: [orderBy, { id: "desc" }], ...getPaginationArgs(query) }),
    prisma.content.count({ where }),
  ]);
  return { items: items.map(toEditorialSummary), meta: buildPaginationMeta(total, query), counts: await workStats(base) };
}

/** Counts per workflow state, for the dashboards and the list tabs. */
export async function workStats(base: Prisma.ContentWhereInput) {
  const [groups, published, words] = await Promise.all([
    prisma.content.groupBy({ by: ["editorialStatus"], where: base, _count: { _all: true } }),
    prisma.content.count({ where: { AND: [base, { editorialStatus: EditorialStatus.APPROVED, status: ContentStatus.PUBLISHED }] } }),
    prisma.content.aggregate({ where: base, _sum: { wordCount: true } }),
  ]);
  const by = Object.fromEntries(Object.values(EditorialStatus).map((s) => [s, 0])) as Record<EditorialStatus, number>;
  for (const g of groups) if (g.editorialStatus) by[g.editorialStatus] = g._count._all;
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  return {
    total,
    ...by,
    pending: by.SUBMITTED + by.IN_REVIEW,
    OPEN: by.WRITING + by.CHANGES_REQUESTED,
    PUBLISHED: published,
    words: words._sum.wordCount ?? 0,
  };
}

/**
 * Saves the writer's (or reviewing editor's) changes through the regular content
 * service, so the same validation applies, then refreshes the word count and history.
 */
export async function saveWork(record: WorkflowRecord, body: SaveWorkBody, user: AuthUser) {
  const { snapshot, note, ...fields } = body;
  const isWriter = user.role === Role.WRITER;
  await contentService.updateContent(record.id, { ...fields, intent: "save" }, user);
  await refreshWordCount(record.id);
  const reason =
    snapshot === "manual" ? RevisionReason.MANUAL : isWriter ? RevisionReason.AUTOSAVE : RevisionReason.EDITOR_EDIT;
  const revisionCreated = snapshot === "none" ? false : await recordRevision(record.id, reason, user, note);
  const saved = await prisma.content.findUnique({
    where: { id: record.id },
    select: { id: true, title: true, slug: true, updatedAt: true, wordCount: true, readMinutes: true },
  });
  return { ...saved!, revisionCreated };
}

// ─── Notifications ───────────────────────────────────────────────────────────

export async function listNotifications(userId: string, query: { page: number; limit: number; unread?: boolean }) {
  const where: Prisma.NotificationWhereInput = { recipientId: userId, ...(query.unread && { readAt: null }) };
  const [items, total, unread] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...getPaginationArgs(query),
      include: { content: { select: { id: true, title: true, type: true, editorialStatus: true } } },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { recipientId: userId, readAt: null } }),
  ]);
  return { items, meta: buildPaginationMeta(total, query), unread };
}

export async function markNotificationsRead(userId: string, ids?: string[]) {
  const { count } = await prisma.notification.updateMany({
    where: { recipientId: userId, readAt: null, ...(ids?.length && { id: { in: ids } }) },
    data: { readAt: new Date() },
  });
  return count;
}

// ─── Activity ────────────────────────────────────────────────────────────────

const WORKFLOW_ACTIONS = ["write", "submit", "resubmit", "withdraw", "review-start", "request-changes", "approve", "publish"];

/** Activity about one writer's work: their own actions and their editor's on their pieces. */
export async function writerActivity(writerId: string, query: { page: number; limit: number }, actions?: string[]) {
  const where: Prisma.ActivityLogWhereInput = {
    entityType: "content",
    details: { path: ["writerId"], equals: writerId },
    ...(actions && { action: { in: actions } }),
  };
  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...getPaginationArgs(query),
      select: { id: true, action: true, entityId: true, entityLabel: true, userId: true, userName: true, details: true, createdAt: true },
    }),
    prisma.activityLog.count({ where }),
  ]);
  return { items, meta: buildPaginationMeta(total, query) };
}

/** Submissions and approvals per week for the last `weeks` weeks (oldest first). */
export async function weeklyFlow(writerFilter: Prisma.ActivityLogWhereInput, weeks = 8) {
  const DAY = 24 * 60 * 60 * 1000;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setTime(start.getTime() - ((start.getDay() + 6) % 7) * DAY - (weeks - 1) * 7 * DAY); // a Monday
  const logs = await prisma.activityLog.findMany({
    where: { ...writerFilter, entityType: "content", createdAt: { gte: start }, action: { in: ["submit", "resubmit", "approve", "request-changes"] } },
    select: { action: true, createdAt: true },
  });
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    weekStart: new Date(start.getTime() + i * 7 * DAY),
    submitted: 0,
    approved: 0,
    returned: 0,
  }));
  for (const log of logs) {
    const bucket = buckets[Math.min(weeks - 1, Math.floor((log.createdAt.getTime() - start.getTime()) / (7 * DAY)))];
    if (!bucket) continue;
    if (log.action === "approve") bucket.approved += 1;
    else if (log.action === "request-changes") bucket.returned += 1;
    else bucket.submitted += 1;
  }
  return buckets;
}

export { WORKFLOW_ACTIONS };
