import type { ActivityLog, ContentDetail, ContentStatus, ContentType, ContentTypeDef, MediaRef } from "./cms";

/** Where a writer's piece is in the review workflow. */
export type EditorialStatus = "WRITING" | "SUBMITTED" | "IN_REVIEW" | "CHANGES_REQUESTED" | "APPROVED";

export type RevisionReason = "AUTOSAVE" | "MANUAL" | "SUBMITTED" | "EDITOR_EDIT" | "RESTORED" | "APPROVED";
export type CommentKind = "FEEDBACK" | "REVISION_REQUEST" | "APPROVAL" | "NOTE" | "REPLY";

/** A row in the writer's list or the editor's review queue. */
export interface WorkSummary {
  id: string;
  type: ContentType;
  typeLabel: string;
  typeLabelBn: string;
  title: string;
  slug: string;
  status: ContentStatus;
  editorialStatus: EditorialStatus;
  statusLabel: string;
  wordCount: number;
  submissionCount: number;
  submittedAt: string | null;
  reviewStartedAt: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string } | null;
  image: MediaRef | null;
  writer: { id: string; name: string; email: string } | null;
  reviewer: { id: string; name: string } | null;
  /** Revision requests the writer hasn't marked done. */
  openRequests: number;
}

/** Counts per state, for tabs and dashboards. */
export interface WorkStats {
  total: number;
  WRITING: number;
  SUBMITTED: number;
  IN_REVIEW: number;
  CHANGES_REQUESTED: number;
  APPROVED: number;
  pending: number;
  OPEN: number;
  PUBLISHED: number;
  words: number;
}

export interface EditorialComment {
  id: string;
  kind: CommentKind;
  message: string;
  quote: string | null;
  parentId: string | null;
  round: number;
  authorId: string | null;
  authorName: string;
  authorRole: string;
  authorAvatar: MediaRef | null;
  resolvedAt: string | null;
  resolvedBy: { id: string; name: string } | null;
  createdAt: string;
}

export interface CommentThread extends EditorialComment {
  replies: EditorialComment[];
}

export interface RevisionSummary {
  id: string;
  number: number;
  reason: RevisionReason;
  note: string | null;
  title: string;
  wordCount: number;
  authorId: string | null;
  authorName: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A stored version: the editable fields as they were. */
export interface RevisionDetail extends RevisionSummary {
  snapshot: Partial<Pick<ContentDetail, "title" | "slug" | "subtitle" | "excerpt" | "description" | "body" | "subtype" | "data" | "categoryId" | "subcategoryId" | "authorName" | "featuredImageId" | "featuredImageAlt" | "featuredImageCaption" | "tags" | "seo">>;
  featuredImage: MediaRef | null;
}

export interface WorkflowInfo {
  editorialStatus: EditorialStatus;
  statusLabel: string;
  wordCount: number;
  submissionCount: number;
  submittedAt: string | null;
  reviewStartedAt: string | null;
  approvedAt: string | null;
  writer: { id: string; name: string; email: string; editor: { id: string; name: string } | null } | null;
  reviewer: { id: string; name: string; email: string } | null;
}

/** Everything the writing or review screen shows about one piece. */
export interface Workspace {
  content: Omit<ContentDetail, "placements">;
  workflow: WorkflowInfo;
  threads: CommentThread[];
  revisions: RevisionSummary[];
  history: Pick<ActivityLog, "id" | "action" | "userId" | "userName" | "details" | "createdAt">[];
  /** What still blocks submission (writer) or publishing (editor). */
  readiness: { path: string; message: string }[];
}

export interface SaveResult {
  id: string;
  title: string;
  slug: string;
  updatedAt: string;
  wordCount: number;
  readMinutes: number | null;
  revisionCreated: boolean;
}

export interface WorkNotification {
  id: string;
  type: string;
  title: string;
  message: string | null;
  actorName: string | null;
  contentId: string | null;
  readAt: string | null;
  createdAt: string;
  content: { id: string; title: string; type: ContentType; editorialStatus: EditorialStatus | null } | null;
}

export interface WriterMeta {
  types: ContentTypeDef[];
  categories: { id: string; name: string; slug: string; children: { id: string; name: string; slug: string; children: { id: string; name: string; slug: string }[] }[] }[];
}

export type WorkActivity = Pick<ActivityLog, "id" | "action" | "entityId" | "entityLabel" | "userId" | "userName" | "details" | "createdAt">;

export interface WriterDashboard {
  stats: WorkStats;
  insights: { averageReviewHours: number | null; firstTimeApprovalRate: number | null };
  drafts: WorkSummary[];
  awaiting: WorkSummary[];
  returned: WorkSummary[];
  approved: WorkSummary[];
  history: WorkActivity[];
  activity: WorkActivity[];
  weekly: { weekStart: string; submitted: number; approved: number; returned: number }[];
}

export interface WriterAccount {
  id: string;
  name: string;
  email: string;
  role: "WRITER";
  roleLabel: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  avatar: MediaRef | null;
  editor: { id: string; name: string } | null;
  stats: { total: number; WRITING: number; SUBMITTED: number; IN_REVIEW: number; CHANGES_REQUESTED: number; APPROVED: number; words: number } | null;
}
