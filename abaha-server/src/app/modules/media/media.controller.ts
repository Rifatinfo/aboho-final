import type { Request, Response } from "express";
import { HttpStatus } from "../../constants/http-status.js";
import { AppError } from "../../errors/app-error.js";
import { requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { roleHasPermission } from "../../utils/permissions.js";
import { storeAudio } from "../../utils/audio-storage.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { mediaService } from "./media.service.js";
import type {
  BulkDeleteBody,
  ListMediaQuery,
  MediaIdParams,
  UpdateMediaBody,
  UploadMediaBody,
} from "./media.validation.js";

const list = catchAsync(async (req: Request, res: Response) => {
  const { items, meta } = await mediaService.listMedia(validatedQuery<ListMediaQuery>(req));
  sendResponse(res, { message: "Media retrieved", data: items, meta });
});

const folders = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, { message: "Folders retrieved", data: await mediaService.listFolders() });
});

const stats = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, { message: "Media stats", data: await mediaService.stats() });
});

const getOne = catchAsync(async (req: Request<MediaIdParams>, res: Response) => {
  sendResponse(res, { message: "Media retrieved", data: await mediaService.getMedia(req.params.id) });
});

const upload = catchAsync(async (req: Request<NoParams, unknown, UploadMediaBody>, res: Response) => {
  const files = Array.isArray(req.files) ? req.files : [];
  const items = await mediaService.uploadMedia(files, req.body, requireUser(req).id);
  await logActivity(req, {
    action: "upload",
    entityType: "media",
    entityId: items.length === 1 ? items[0]!.id : null,
    entityLabel: items.length === 1 ? items[0]!.originalName : `${items.length} images`,
    details: { count: items.length, folder: req.body.folder ?? null },
  });
  sendResponse(res, {
    statusCode: HttpStatus.CREATED,
    message: `${items.length} image${items.length === 1 ? "" : "s"} uploaded`,
    data: items,
  });
});

const uploadAudio = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) throw AppError.badRequest('Attach the audio file in the "audio" field');
  const audio = await storeAudio(req.file);
  await logActivity(req, {
    action: "upload",
    entityType: "media",
    entityLabel: audio.originalName,
    details: { kind: "audio", path: audio.path, size: audio.size, mimeType: audio.mimeType },
  });
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Audio uploaded", data: audio });
});

const update = catchAsync(async (req: Request<MediaIdParams, unknown, UpdateMediaBody>, res: Response) => {
  const item = await mediaService.updateMedia(req.params.id, req.body);
  await logActivity(req, { action: "update", entityType: "media", entityId: item.id, entityLabel: item.originalName });
  notifyFrontend();
  sendResponse(res, { message: "Media updated", data: item });
});

const replace = catchAsync(async (req: Request<MediaIdParams>, res: Response) => {
  if (!req.file) throw AppError.badRequest('Attach the new image in the "image" field');
  const item = await mediaService.replaceMedia(req.params.id, req.file);
  await logActivity(req, { action: "replace", entityType: "media", entityId: item.id, entityLabel: item.originalName });
  notifyFrontend();
  sendResponse(res, { message: "Image replaced", data: item });
});

/** Everyone may delete their own uploads; media.delete also allows deleting anyone's. */
async function deleteScope(req: Request): Promise<string | undefined> {
  const user = requireUser(req);
  return (await roleHasPermission(user.role, "media.delete")) ? undefined : user.id;
}

const remove = catchAsync(async (req: Request<MediaIdParams>, res: Response) => {
  const { force } = validatedQuery<{ force: boolean }>(req);
  const removed = await mediaService.deleteMedia(req.params.id, force, await deleteScope(req));
  await logActivity(req, { action: "delete", entityType: "media", entityId: req.params.id, entityLabel: removed.name });
  notifyFrontend();
  sendResponse(res, { message: "Media deleted", data: null });
});

const bulkRemove = catchAsync(async (req: Request<NoParams, unknown, BulkDeleteBody>, res: Response) => {
  const result = await mediaService.bulkDelete(req.body.ids, req.body.force, await deleteScope(req));
  if (result.deleted.length > 0) {
    await logActivity(req, {
      action: "delete",
      entityType: "media",
      entityLabel: `${result.deleted.length} images`,
      details: { ids: result.deleted },
    });
    notifyFrontend();
  }
  sendResponse(res, {
    message: `${result.deleted.length} deleted${result.skipped.length ? `, ${result.skipped.length} skipped` : ""}`,
    data: result,
  });
});

export const mediaController = { list, folders, stats, getOne, upload, uploadAudio, update, replace, remove, bulkRemove };
