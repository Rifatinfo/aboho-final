import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { authorize, requirePermission } from "../../middlewares/auth.js";
import { uploadSingleInteractive } from "../../middlewares/upload.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { contentController as c } from "./content.controller.js";
import {
  addPlacementBodySchema,
  bulkActionBodySchema,
  contentIdParamsSchema,
  createContentBodySchema,
  listContentQuerySchema,
  placementCheckBodySchema,
  placementIdParamsSchema,
  reorderPlacementsBodySchema,
  scheduleBodySchema,
  updateContentBodySchema,
  updatePlacementBodySchema,
  updatePlacementsBodySchema,
} from "./content.validation.js";

/**
 * Mounted at /cms/content. Finer rules (publishing, editing live content,
 * changing placements) are enforced in the service from the role's permissions.
 */
export const ContentRoutes = Router();

const params = validateRequest({ params: contentIdParamsSchema });

ContentRoutes.get("/types", c.types);
ContentRoutes.get("/", requirePermission("content.view"), validateRequest({ query: listContentQuerySchema }), c.list);
ContentRoutes.post("/", requirePermission("content.create"), validateRequest({ body: createContentBodySchema }), c.create);
ContentRoutes.post("/bulk", validateRequest({ body: bulkActionBodySchema }), c.bulk);
ContentRoutes.post("/placement-options", requirePermission("content.view"), validateRequest({ body: placementCheckBodySchema }), c.options);
ContentRoutes.post(
  "/preview",
  requirePermission("content.view"),
  validateRequest({ body: createContentBodySchema.extend({ id: contentIdParamsSchema.shape.id.optional() }) }),
  c.preview,
);

// A script for one article's page: administrators only, whatever the role permissions say.
ContentRoutes.post("/interactive", authorize(Role.ADMIN), uploadSingleInteractive("file"), c.uploadInteractive);

ContentRoutes.post(
  "/placements",
  requirePermission("content.place"),
  validateRequest({ body: addPlacementBodySchema }),
  c.addOne,
);
ContentRoutes.post("/placements/reorder", requirePermission("content.place"), validateRequest({ body: reorderPlacementsBodySchema }), c.reorder);
ContentRoutes.patch(
  "/placements/:placementId",
  requirePermission("content.place"),
  validateRequest({ params: placementIdParamsSchema, body: updatePlacementBodySchema }),
  c.patchPlacement,
);
ContentRoutes.delete(
  "/placements/:placementId",
  requirePermission("content.place"),
  validateRequest({ params: placementIdParamsSchema }),
  c.removePlacement,
);

ContentRoutes.get("/:id", requirePermission("content.view"), params, c.getOne);
ContentRoutes.patch(
  "/:id",
  requirePermission("content.edit"),
  validateRequest({ params: contentIdParamsSchema, body: updateContentBodySchema }),
  c.update,
);
ContentRoutes.put(
  "/:id/placements",
  requirePermission("content.place"),
  validateRequest({ params: contentIdParamsSchema, body: updatePlacementsBodySchema }),
  c.placements,
);
ContentRoutes.post("/:id/publish", params, c.publish);
ContentRoutes.post("/:id/unpublish", params, c.unpublish);
ContentRoutes.post("/:id/archive", params, c.archive);
ContentRoutes.post("/:id/restore", params, c.restore);
ContentRoutes.post("/:id/schedule", validateRequest({ params: contentIdParamsSchema, body: scheduleBodySchema }), c.schedule);
ContentRoutes.post("/:id/duplicate", requirePermission("content.create"), params, c.duplicate);
ContentRoutes.delete("/:id", requirePermission("content.delete"), params, c.remove);
