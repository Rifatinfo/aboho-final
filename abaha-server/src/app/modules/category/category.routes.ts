import { Router } from "express";
import { requirePermission } from "../../middlewares/auth.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { categoryController } from "./category.controller.js";
import {
  categoryIdParamsSchema,
  createCategoryBodySchema,
  deleteCategoryQuerySchema,
  listCategoriesQuerySchema,
  reorderCategoriesBodySchema,
  updateCategoryBodySchema,
} from "./category.validation.js";

/** Mounted at /cms/categories. Reading is open to all staff (needed for content placement). */
export const CategoryRoutes = Router();

const manage = requirePermission("structure.manage");

CategoryRoutes.get("/", validateRequest({ query: listCategoriesQuerySchema }), categoryController.list);
CategoryRoutes.post("/", manage, validateRequest({ body: createCategoryBodySchema }), categoryController.create);
CategoryRoutes.post("/reorder", manage, validateRequest({ body: reorderCategoriesBodySchema }), categoryController.reorder);
CategoryRoutes.get("/:id", validateRequest({ params: categoryIdParamsSchema }), categoryController.getOne);
CategoryRoutes.patch(
  "/:id",
  manage,
  validateRequest({ params: categoryIdParamsSchema, body: updateCategoryBodySchema }),
  categoryController.update,
);
CategoryRoutes.delete(
  "/:id",
  manage,
  validateRequest({ params: categoryIdParamsSchema, query: deleteCategoryQuerySchema }),
  categoryController.remove,
);
