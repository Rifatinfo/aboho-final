import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { structureController as c } from "./structure.controller.js";
import {
  createRouteBodySchema,
  createSectionBodySchema,
  idParamsSchema,
  listRoutesQuerySchema,
  listSectionsQuerySchema,
  reorderBodySchema,
  sectionPlacementsQuerySchema,
  updatePageBodySchema,
  updateRouteBodySchema,
  updateSectionBodySchema,
} from "./structure.validation.js";

/**
 * Mounted at /cms: /structure, /pages, /routes, /sections.
 * Reading is open to all staff (the placement wizard needs it); changes need
 * structure.manage (or seo.manage for page SEO, checked in the body below).
 */
export const StructureRoutes = Router();

const manage = requirePermission("structure.manage");
const params = validateRequest({ params: idParamsSchema });

StructureRoutes.get("/structure", c.tree);

StructureRoutes.get("/pages", c.listPages);
StructureRoutes.get("/pages/:id", params, c.getPage);
StructureRoutes.patch("/pages/:id", manage, validateRequest({ params: idParamsSchema, body: updatePageBodySchema }), c.updatePage);

StructureRoutes.get("/routes", validateRequest({ query: listRoutesQuerySchema }), c.listRoutes);
StructureRoutes.post("/routes", manage, validateRequest({ body: createRouteBodySchema }), c.createRoute);
StructureRoutes.post("/routes/reorder", manage, validateRequest({ body: reorderBodySchema }), c.reorderRoutes);
StructureRoutes.patch("/routes/:id", manage, validateRequest({ params: idParamsSchema, body: updateRouteBodySchema }), c.updateRoute);
StructureRoutes.delete("/routes/:id", manage, params, c.deleteRoute);

StructureRoutes.get("/sections", validateRequest({ query: listSectionsQuerySchema }), c.listSections);
StructureRoutes.post("/sections", manage, validateRequest({ body: createSectionBodySchema }), c.createSection);
StructureRoutes.post("/sections/reorder", manage, validateRequest({ body: reorderBodySchema }), c.reorderSections);
StructureRoutes.get("/sections/:id", validateRequest({ params: idParamsSchema, query: sectionPlacementsQuerySchema }), c.getSection);
StructureRoutes.patch(
  "/sections/:id",
  manage,
  validateRequest({ params: idParamsSchema, body: updateSectionBodySchema }),
  c.updateSection,
);
StructureRoutes.delete("/sections/:id", manage, params, c.deleteSection);
