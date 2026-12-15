import type { Request, Response } from "express";
import { HttpStatus } from "../../constants/http-status.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { structureService } from "./structure.service.js";
import type {
  CreateRouteBody,
  CreateSectionBody,
  IdParams,
  ListRoutesQuery,
  ListSectionsQuery,
  ReorderBody,
  UpdatePageBody,
  UpdateRouteBody,
  UpdateSectionBody,
} from "./structure.validation.js";

const tree = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, { message: "Site structure", data: await structureService.getStructureTree() });
});

// Pages
const listPages = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, { message: "Pages retrieved", data: await structureService.listPages() });
});
const getPage = catchAsync(async (req: Request<IdParams>, res: Response) => {
  sendResponse(res, { message: "Page retrieved", data: await structureService.getPage(req.params.id) });
});
const updatePage = catchAsync(async (req: Request<IdParams, unknown, UpdatePageBody>, res: Response) => {
  const page = await structureService.updatePage(req.params.id, req.body);
  await logActivity(req, {
    action: req.body.isVisible === undefined ? "update" : req.body.isVisible ? "show" : "hide",
    entityType: "page",
    entityId: page.id,
    entityLabel: `${page.title} (${page.path})`,
    details: { fields: Object.keys(req.body) },
  });
  notifyFrontend();
  sendResponse(res, { message: "Page updated", data: page });
});

// Routes
const listRoutes = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, { message: "Routes retrieved", data: await structureService.listRoutes(validatedQuery<ListRoutesQuery>(req)) });
});
const createRoute = catchAsync(async (req: Request<NoParams, unknown, CreateRouteBody>, res: Response) => {
  const route = await structureService.createRoute(req.body);
  await logActivity(req, { action: "create", entityType: "route", entityId: route.id, entityLabel: route.path });
  notifyFrontend();
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Route created", data: route });
});
const updateRoute = catchAsync(async (req: Request<IdParams, unknown, UpdateRouteBody>, res: Response) => {
  const route = await structureService.updateRoute(req.params.id, req.body);
  await logActivity(req, { action: "update", entityType: "route", entityId: route.id, entityLabel: route.path });
  notifyFrontend();
  sendResponse(res, { message: "Route updated", data: route });
});
const deleteRoute = catchAsync(async (req: Request<IdParams>, res: Response) => {
  const route = await structureService.deleteRoute(req.params.id);
  await logActivity(req, { action: "delete", entityType: "route", entityId: route.id, entityLabel: route.path });
  notifyFrontend();
  sendResponse(res, { message: "Route deleted", data: null });
});
const reorderRoutes = catchAsync(async (req: Request<NoParams, unknown, ReorderBody>, res: Response) => {
  await structureService.reorderRoutes(req.body);
  await logActivity(req, { action: "reorder", entityType: "route", entityLabel: `${req.body.items.length} routes` });
  notifyFrontend();
  sendResponse(res, { message: "Order saved", data: null });
});

// Sections
const listSections = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, {
    message: "Sections retrieved",
    data: await structureService.listSections(validatedQuery<ListSectionsQuery>(req)),
  });
});
const getSection = catchAsync(async (req: Request<IdParams>, res: Response) => {
  const { routeId } = validatedQuery<{ routeId?: string }>(req);
  sendResponse(res, { message: "Section retrieved", data: await structureService.getSection(req.params.id, routeId) });
});
const createSection = catchAsync(async (req: Request<NoParams, unknown, CreateSectionBody>, res: Response) => {
  const section = await structureService.createSection(req.body);
  await logActivity(req, { action: "create", entityType: "section", entityId: section.id, entityLabel: section.name });
  notifyFrontend();
  sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Section created", data: section });
});
const updateSection = catchAsync(async (req: Request<IdParams, unknown, UpdateSectionBody>, res: Response) => {
  const section = await structureService.updateSection(req.params.id, req.body);
  await logActivity(req, {
    action: "update",
    entityType: "section",
    entityId: section.id,
    entityLabel: section.name,
    details: { fields: Object.keys(req.body) },
  });
  notifyFrontend();
  sendResponse(res, { message: "Section updated", data: section });
});
const deleteSection = catchAsync(async (req: Request<IdParams>, res: Response) => {
  const section = await structureService.deleteSection(req.params.id);
  await logActivity(req, { action: "delete", entityType: "section", entityId: section.id, entityLabel: section.name });
  notifyFrontend();
  sendResponse(res, { message: "Section deleted", data: null });
});
const reorderSections = catchAsync(async (req: Request<NoParams, unknown, ReorderBody>, res: Response) => {
  await structureService.reorderSections(req.body);
  await logActivity(req, { action: "reorder", entityType: "section", entityLabel: `${req.body.items.length} sections` });
  notifyFrontend();
  sendResponse(res, { message: "Order saved", data: null });
});

export const structureController = {
  tree,
  listPages,
  getPage,
  updatePage,
  listRoutes,
  createRoute,
  updateRoute,
  deleteRoute,
  reorderRoutes,
  listSections,
  getSection,
  createSection,
  updateSection,
  deleteSection,
  reorderSections,
};
