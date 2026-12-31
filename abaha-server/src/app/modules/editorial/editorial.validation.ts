import { z } from "zod";
import { EditorialStatus } from "../../../generated/prisma/enums.js";
import { WRITER_CONTENT_TYPES } from "../../constants/permissions.js";
import { paginationQuerySchema } from "../../utils/pagination.js";
import { updateContentBodySchema } from "../content/content.validation.js";

export const idParams = z.object({ id: z.uuid("Invalid id") });
export const revisionParams = z.object({ id: z.uuid(), revisionId: z.uuid() });
export const commentParams = z.object({ id: z.uuid(), commentId: z.uuid() });

const statusFilter = z.union([z.enum(EditorialStatus), z.enum(["PUBLISHED", "OPEN", "PENDING"])]);

export const listWorkQuery = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(200).optional(),
  /** An editorial status, PUBLISHED (approved and live), OPEN (the writer can still edit) or PENDING (with the editor). */
  status: statusFilter.optional(),
  type: z.enum(WRITER_CONTENT_TYPES).optional(),
  writerId: z.uuid().optional(),
  sortBy: z.enum(["updatedAt", "createdAt", "submittedAt", "title", "wordCount"]).default("updatedAt"),
});
export type ListWorkQuery = z.infer<typeof listWorkQuery>;

export const createWorkBody = z.object({
  type: z.enum(WRITER_CONTENT_TYPES),
  title: z.string().trim().max(500).default(""),
});

/**
 * What a writer (or the reviewing editor) may change. Placement, publishing,
 * featuring and the author profile stay with the CMS.
 */
export const saveWorkBody = updateContentBodySchema
  .omit({ placements: true, intent: true, isFeatured: true, views: true, publishedAt: true, scheduledAt: true, interactive: true })
  .extend({
    // Drafts may be untitled while the writer is still thinking.
    title: z.string().trim().max(500).optional(),
    /** auto: an autosave (coalesced); manual: "Save version"; none: no history entry. */
    snapshot: z.enum(["none", "auto", "manual"]).default("auto"),
    note: z.string().trim().max(300).optional(),
  });
export type SaveWorkBody = z.infer<typeof saveWorkBody>;

export const writerSaveBody = saveWorkBody.omit({ authorId: true });

export const noteBody = z.object({ note: z.string().trim().max(2000).optional() });
export const messageBody = z.object({ message: z.string().trim().min(1, "Write a message").max(5000) });
export const optionalMessageBody = z.object({ message: z.string().trim().max(5000).optional() });
export const requestChangesBody = z.object({
  message: z.string().trim().min(10, "Explain what needs to change (at least 10 characters)").max(10_000),
  quote: z.string().trim().max(1000).optional(),
});
export const commentBody = z.object({
  message: z.string().trim().min(1, "Write a comment").max(5000),
  quote: z.string().trim().max(1000).optional(),
  parentId: z.uuid().optional(),
});
export const resolveBody = z.object({ resolved: z.boolean().default(true) });

export const notificationsQuery = paginationQuerySchema.extend({
  unread: z.stringbool().optional(),
});
export const readNotificationsBody = z.object({
  /** Omit to mark everything read. */
  ids: z.array(z.uuid()).max(200).optional(),
});

export const activityQuery = paginationQuerySchema.extend({ limit: z.coerce.number().int().min(1).max(100).default(30) });
