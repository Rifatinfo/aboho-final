import { Router } from "express";
import { requireAnyPermission, requirePermission } from "../../middlewares/auth.js";
import { uploadImages, uploadSingleAudio, uploadSingleImage } from "../../middlewares/upload.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { mediaController } from "./media.controller.js";
import {
  bulkDeleteBodySchema,
  deleteMediaQuerySchema,
  listMediaQuerySchema,
  mediaIdParamsSchema,
  updateMediaBodySchema,
  uploadMediaBodySchema,
} from "./media.validation.js";

/** Mounted at /cms/media (behind authenticate + requireStaff). */
export const MediaRoutes = Router();

MediaRoutes.get("/", requirePermission("media.view"), validateRequest({ query: listMediaQuerySchema }), mediaController.list);
MediaRoutes.get("/folders", requirePermission("media.view"), mediaController.folders);
MediaRoutes.get("/stats", requirePermission("media.view"), mediaController.stats);
// Multer must run before validation so the multipart text fields exist on req.body.
MediaRoutes.post(
  "/",
  requirePermission("media.upload"),
  uploadImages("images"),
  validateRequest({ body: uploadMediaBodySchema }),
  mediaController.upload,
);
// Audio for content (article narration). Stored as a file and referenced from the content item's data.
MediaRoutes.post("/audio", requirePermission("media.upload"), uploadSingleAudio("audio"), mediaController.uploadAudio);
// Deleting: own uploads with media.view; anyone's with media.delete (ownership checked in the controller).
MediaRoutes.post(
  "/bulk-delete",
  requireAnyPermission("media.view", "media.delete"),
  validateRequest({ body: bulkDeleteBodySchema }),
  mediaController.bulkRemove,
);
MediaRoutes.get("/:id", requirePermission("media.view"), validateRequest({ params: mediaIdParamsSchema }), mediaController.getOne);
MediaRoutes.patch(
  "/:id",
  requirePermission("media.edit"),
  validateRequest({ params: mediaIdParamsSchema, body: updateMediaBodySchema }),
  mediaController.update,
);
MediaRoutes.put(
  "/:id/file",
  requirePermission("media.edit"),
  validateRequest({ params: mediaIdParamsSchema }),
  uploadSingleImage("image"),
  mediaController.replace,
);
MediaRoutes.delete(
  "/:id",
  requireAnyPermission("media.view", "media.delete"),
  validateRequest({ params: mediaIdParamsSchema, query: deleteMediaQuerySchema }),
  mediaController.remove,
);
