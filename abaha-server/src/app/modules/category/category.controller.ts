import type { Request, Response } from "express";
import { HttpStatus } from "../../constants/http-status.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { categoryService } from "./category.service.js";
import type {
  CategoryIdParams,
  CreateCategoryBody,
  DeleteCategoryQuery,
  ListCategoriesQuery,
  ReorderCategoriesBody,
  UpdateCategoryBody,
} from "./category.validation.js";

const list = catchAsync(async (req: Request, res: Response) => {
  const data = await categoryService.listCategories(validatedQuery<ListCategoriesQuery>(req));
  sendResponse(res, { message: "Categories retrieved", data });
});

const getOne = catchAsync(async (req: Request<CategoryIdParams>, res: Response) => {
  sendResponse(res, { message: "Category retrieved", data: await categoryService.getCategory(req.params.id) });
});

const create = catchAsync(async (req: Request<NoParams, unknown, CreateCategoryBody>, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  await logActivity(req, {
    action: "create",
    entityType: category.parentId ? "subcategory" : "category",
    entityId: category.id,
    entityLabel: category.name,
  });
  notifyFrontend();
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Category created", data: category });
});

const update = catchAsync(async (req: Request<CategoryIdParams, unknown, UpdateCategoryBody>, res: Response) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  await logActivity(req, {
    action: "update",
    entityType: category.parentId ? "subcategory" : "category",
    entityId: category.id,
    entityLabel: category.name,
    details: { fields: Object.keys(req.body) },
  });
  notifyFrontend();
  sendResponse(res, { message: "Category updated", data: category });
});

const reorder = catchAsync(async (req: Request<NoParams, unknown, ReorderCategoriesBody>, res: Response) => {
  await categoryService.reorderCategories(req.body);
  await logActivity(req, { action: "reorder", entityType: "category", entityLabel: `${req.body.items.length} categories` });
  notifyFrontend();
  sendResponse(res, { message: "Order saved", data: null });
});

const remove = catchAsync(async (req: Request<CategoryIdParams>, res: Response) => {
  const removed = await categoryService.deleteCategory(req.params.id, validatedQuery<DeleteCategoryQuery>(req));
  await logActivity(req, {
    action: "delete",
    entityType: removed.parentId ? "subcategory" : "category",
    entityId: removed.id,
    entityLabel: removed.name,
  });
  notifyFrontend();
  sendResponse(res, { message: "Category deleted", data: null });
});

export const categoryController = { list, getOne, create, update, reorder, remove };
