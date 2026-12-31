import type { Request, Response } from "express";
import { HttpStatus } from "../../constants/http-status.js";
import { AppError } from "../../errors/app-error.js";
import { requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { storeInteractivePackage } from "../../utils/interactive-storage.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { CONTENT_TYPES } from "./content-types.js";
import { addPlacement, deletePlacement, placementOptions, reorderPlacements, updatePlacement } from "./content.placement.js";
import { contentService } from "./content.service.js";
import type {
  BulkActionBody,
  ContentIdParams,
  CreateContentBody,
  ListContentQuery,
  PlacementCheckBody,
  ReorderPlacementsBody,
  UpdateContentBody,
  UpdatePlacementBody,
} from "./content.validation.js";

const STATUS_ACTION: Record<string, string> = { publish: "publish", schedule: "schedule", draft: "unpublish" };

const types = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, { message: "Content types", data: CONTENT_TYPES });
});

const list = catchAsync(async (req: Request, res: Response) => {
  const { items, meta, counts } = await contentService.listContent(validatedQuery<ListContentQuery>(req));
  res.status(HttpStatus.OK).json({ success: true, message: "Content retrieved", data: items, meta, counts });
});

const getOne = catchAsync(async (req: Request<ContentIdParams>, res: Response) => {
  sendResponse(res, { message: "Content retrieved", data: await contentService.getContent(req.params.id) });
});

const create = catchAsync(async (req: Request<NoParams, unknown, CreateContentBody>, res: Response) => {
  const content = await contentService.createContent(req.body, requireUser(req));
  await logActivity(req, {
    action: "create",
    entityType: "content",
    entityId: content.id,
    entityLabel: content.title,
    details: { type: content.type, status: content.status, placements: content.placements.length },
  });
  if (req.body.intent === "publish" || req.body.intent === "schedule") {
    await logActivity(req, {
      action: req.body.intent,
      entityType: "content",
      entityId: content.id,
      entityLabel: content.title,
      ...(content.scheduledAt && { details: { scheduledAt: content.scheduledAt.toISOString() } }),
    });
  }
  notifyFrontend();
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Content created", data: content });
});

const update = catchAsync(async (req: Request<ContentIdParams, unknown, UpdateContentBody>, res: Response) => {
  await contentService.assertNotInReview(req.params.id);
  const content = await contentService.updateContent(req.params.id, req.body, requireUser(req));
  const statusAction = STATUS_ACTION[req.body.intent];
  await logActivity(req, {
    action: "update",
    entityType: "content",
    entityId: content.id,
    entityLabel: content.title,
    details: { fields: Object.keys(req.body).filter((k) => k !== "intent" && k !== "expectedUpdatedAt") },
  });
  if (statusAction) {
    await logActivity(req, { action: statusAction, entityType: "content", entityId: content.id, entityLabel: content.title });
  }
  notifyFrontend();
  sendResponse(res, { message: "Content saved", data: content });
});

const placements = catchAsync(async (req: Request<ContentIdParams, unknown, { placements: CreateContentBody["placements"] }>, res: Response) => {
  const content = await contentService.setPlacements(req.params.id, req.body.placements ?? [], requireUser(req));
  await logActivity(req, {
    action: "place",
    entityType: "content",
    entityId: content.id,
    entityLabel: content.title,
    details: { placements: content.placements.map((p) => `${p.section.page.title} › ${p.route.label} › ${p.section.name}`) },
  });
  notifyFrontend();
  sendResponse(res, { message: "Placements saved", data: content });
});

const statusChange = (action: "publish" | "unpublish" | "archive" | "restore" | "schedule") =>
  catchAsync(async (req: Request<ContentIdParams, unknown, { scheduledAt?: Date }>, res: Response) => {
    const content = await contentService.transition(req.params.id, action, requireUser(req), req.body?.scheduledAt);
    await logActivity(req, {
      action,
      entityType: "content",
      entityId: content.id,
      entityLabel: content.title,
      ...(action === "schedule" && { details: { scheduledAt: content.scheduledAt?.toISOString() ?? null } }),
    });
    notifyFrontend();
    const messages = { publish: "Published", unpublish: "Moved to drafts", archive: "Archived", restore: "Restored to drafts", schedule: "Scheduled" };
    sendResponse(res, { message: messages[action], data: content });
  });

const duplicate = catchAsync(async (req: Request<ContentIdParams>, res: Response) => {
  const content = await contentService.duplicateContent(req.params.id, requireUser(req));
  await logActivity(req, { action: "duplicate", entityType: "content", entityId: content.id, entityLabel: content.title });
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Copy created as a draft", data: content });
});

const remove = catchAsync(async (req: Request<ContentIdParams>, res: Response) => {
  const removed = await contentService.deleteContent(req.params.id);
  await logActivity(req, { action: "delete", entityType: "content", entityId: removed.id, entityLabel: removed.title, details: { type: removed.type } });
  notifyFrontend();
  sendResponse(res, { message: "Content deleted", data: null });
});

const bulk = catchAsync(async (req: Request<NoParams, unknown, BulkActionBody>, res: Response) => {
  const result = await contentService.bulkAction(req.body, requireUser(req));
  if (result.done.length) {
    await logActivity(req, {
      action: req.body.action,
      entityType: "content",
      entityLabel: `${result.done.length} items`,
      details: { ids: result.done },
    });
    notifyFrontend();
  }
  sendResponse(res, {
    message: `${result.done.length} updated${result.failed.length ? `, ${result.failed.length} failed` : ""}`,
    data: result,
  });
});

const options = catchAsync(async (req: Request<NoParams, unknown, PlacementCheckBody>, res: Response) => {
  sendResponse(res, { message: "Placement options", data: await placementOptions(req.body) });
});

const preview = catchAsync(async (req: Request<NoParams, unknown, CreateContentBody & { id?: string }>, res: Response) => {
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Preview ready", data: await contentService.createPreview(req.body, requireUser(req)) });
});

/** Unpacks an uploaded .js/.zip animation. It runs on the site only once it is saved on an item and switched on. */
const uploadInteractive = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) throw AppError.badRequest('Attach the animation file (.js or .zip) in the "file" field');
  const stored = await storeInteractivePackage(req.file);
  await logActivity(req, {
    action: "upload",
    entityType: "media",
    entityLabel: stored.name,
    details: { kind: "interactive", packageId: stored.packageId, files: stored.files, size: stored.size },
  });
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Animation uploaded", data: stored });
});

// Placement management from the section side (/admin/sections)
const addOne = catchAsync(async (req: Request<NoParams, unknown, { contentId: string; sectionId: string; routeId: string; isPinned: boolean }>, res: Response) => {
  const placement = await addPlacement(req.body);
  await logActivity(req, {
    action: "place",
    entityType: "content",
    entityId: placement.content.id,
    entityLabel: placement.content.title,
    details: { section: placement.section.name },
  });
  notifyFrontend();
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Added to the section", data: placement });
});

const reorder = catchAsync(async (req: Request<NoParams, unknown, ReorderPlacementsBody>, res: Response) => {
  await reorderPlacements(req.body);
  await logActivity(req, { action: "reorder", entityType: "placement", entityLabel: `${req.body.items.length} items`, details: { sectionId: req.body.sectionId } });
  notifyFrontend();
  sendResponse(res, { message: "Order saved", data: null });
});

const patchPlacement = catchAsync(async (req: Request<{ placementId: string }, unknown, UpdatePlacementBody>, res: Response) => {
  const placement = await updatePlacement(req.params.placementId, req.body);
  await logActivity(req, {
    action: "update",
    entityType: "placement",
    entityId: placement.id,
    entityLabel: `${placement.content.title} › ${placement.section.name}`,
    details: { fields: Object.keys(req.body) },
  });
  notifyFrontend();
  sendResponse(res, { message: "Placement updated", data: placement });
});

const removePlacement = catchAsync(async (req: Request<{ placementId: string }>, res: Response) => {
  const placement = await deletePlacement(req.params.placementId);
  await logActivity(req, {
    action: "unplace",
    entityType: "placement",
    entityId: placement.id,
    entityLabel: `${placement.content.title} › ${placement.section.name}`,
  });
  notifyFrontend();
  sendResponse(res, { message: "Removed from section", data: null });
});

export const contentController = {
  types,
  list,
  getOne,
  create,
  update,
  placements,
  publish: statusChange("publish"),
  unpublish: statusChange("unpublish"),
  archive: statusChange("archive"),
  restore: statusChange("restore"),
  schedule: statusChange("schedule"),
  duplicate,
  remove,
  bulk,
  options,
  preview,
  uploadInteractive,
  addOne,
  reorder,
  patchPlacement,
  removePlacement,
};
