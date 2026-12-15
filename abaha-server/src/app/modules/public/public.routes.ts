import { Router, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { ContentType } from "../../../generated/prisma/enums.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { sendResponse } from "../../utils/send-response.js";
import { contentService } from "../content/content.service.js";
import { publicService, type ComposeParams, type ListParams } from "./public.service.js";

/**
 * Mounted at /public. Read-only, unauthenticated: everything the public site
 * (abaha-client) renders comes from here. Only live content is ever returned.
 */
export const PublicRoutes = Router();

const types = z
  .string()
  .max(400)
  .transform((v) => v.split(",").filter(Boolean))
  .pipe(z.array(z.enum(ContentType)))
  .optional();

const slugParams = z.object({ slug: z.string().trim().min(1).max(200) });

PublicRoutes.get(
  "/site",
  catchAsync(async (_req: Request, res: Response) => {
    sendResponse(res, { message: "Site", data: await publicService.getSite() });
  }),
);

PublicRoutes.get(
  "/pages/:key",
  validateRequest({
    params: z.object({ key: z.string().trim().min(1).max(60) }),
    query: z.object({
      route: z.string().trim().max(120).optional(),
      tab: z.string().trim().max(120).optional(),
      topic: z.string().trim().max(160).optional(),
      q: z.string().trim().max(200).optional(),
    }),
  }),
  catchAsync(async (req: Request<{ key: string }>, res: Response) => {
    const data = await publicService.composePage(req.params.key, validatedQuery<ComposeParams>(req));
    sendResponse(res, { message: "Page", data });
  }),
);

PublicRoutes.get(
  "/content",
  validateRequest({
    query: z.object({
      types,
      subtype: z.string().trim().max(60).optional(),
      category: z.string().trim().max(160).optional(),
      author: z.string().trim().max(160).optional(),
      exclude: z
        .string()
        .max(2000)
        .transform((v) => v.split(",").filter(Boolean))
        .optional(),
      sort: z.enum(["latest", "popular"]).default("latest"),
      q: z.string().trim().max(200).optional(),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      page: z.coerce.number().int().min(1).default(1),
    }),
  }),
  catchAsync(async (req: Request, res: Response) => {
    const { items, total } = await publicService.listContent(validatedQuery<ListParams>(req));
    sendResponse(res, { message: "Content", data: { items, total } });
  }),
);

PublicRoutes.get(
  "/slugs",
  validateRequest({ query: z.object({ types }) }),
  catchAsync(async (req: Request, res: Response) => {
    const { types: list } = validatedQuery<{ types?: ContentType[] }>(req);
    sendResponse(res, { message: "Slugs", data: await publicService.listSlugs(list) });
  }),
);

PublicRoutes.get(
  "/content/:slug",
  validateRequest({ params: slugParams, query: z.object({ types }) }),
  catchAsync(async (req: Request<{ slug: string }>, res: Response) => {
    const { types: list } = validatedQuery<{ types?: ContentType[] }>(req);
    sendResponse(res, { message: "Content", data: await publicService.getContentDetail(req.params.slug, list) });
  }),
);

// Repeat views are de-duplicated in view-counter.ts; this only stops floods.
const viewLimiter = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false });
const header = (req: Request, name: string) => req.get(name) || undefined;

PublicRoutes.post(
  "/content/:slug/view",
  viewLimiter,
  // The visitor id goes in the query string so the browser can send the
  // request without a CORS preflight.
  validateRequest({ params: slugParams, query: z.object({ v: z.uuid().optional().catch(undefined) }) }),
  catchAsync(async (req: Request<{ slug: string }>, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    const data = await publicService.recordView(req.params.slug, {
      visitorId: validatedQuery<{ v?: string }>(req).v,
      ip: req.ip ?? req.socket.remoteAddress ?? "",
      userAgent: header(req, "user-agent"),
      purpose: header(req, "sec-purpose") ?? header(req, "purpose") ?? header(req, "x-purpose") ?? header(req, "x-moz"),
    });
    sendResponse(res, { message: data.counted ? "View counted" : "View already counted", data });
  }),
);

PublicRoutes.get(
  "/authors",
  catchAsync(async (_req: Request, res: Response) => {
    sendResponse(res, { message: "Authors", data: await publicService.listAuthors() });
  }),
);

PublicRoutes.get(
  "/authors/:slug",
  validateRequest({ params: slugParams }),
  catchAsync(async (req: Request<{ slug: string }>, res: Response) => {
    sendResponse(res, { message: "Author", data: await publicService.getAuthor(req.params.slug) });
  }),
);

PublicRoutes.get(
  "/preview/:token",
  validateRequest({ params: z.object({ token: z.string().min(20).max(100) }) }),
  catchAsync(async (req: Request<{ token: string }>, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    sendResponse(res, { message: "Preview", data: contentService.getPreview(req.params.token) });
  }),
);
