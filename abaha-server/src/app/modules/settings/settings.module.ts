import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { requirePermission } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { asJson, jsonObject, nullableJson } from "../../utils/json.js";
import { buildPaginationMeta, getPaginationArgs, paginationQuerySchema } from "../../utils/pagination.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { seoSchema } from "../category/category.validation.js";
import { contentDetailPath } from "../content/content-types.js";
import { lookupImages } from "../content/content.service.js";

// ─── Settings ────────────────────────────────────────────────────────────────

const optionalUrl = z.union([z.url().max(1000), z.literal("")]).optional();

export const SETTING_SCHEMAS = {
  site: z.object({
    name: z.string().trim().min(1).max(120),
    tagline: z.string().trim().max(300).default(""),
    logoId: z.uuid().nullable().optional(),
    copyright: z.string().trim().max(300).default(""),
    telegramUrl: optionalUrl,
    telegramLabel: z.string().trim().max(120).optional(),
  }),
  contact: z.object({
    email: z.union([z.email().max(255), z.literal("")]).default(""),
    phone: z.string().trim().max(60).optional(),
    address: z.string().trim().max(500).default(""),
  }),
  seo: z.object({
    defaultTitle: z.string().trim().min(1).max(200),
    titleTemplate: z
      .string()
      .trim()
      .max(200)
      .refine((v) => v.includes("%s"), "The template must contain %s where the page title goes"),
    defaultDescription: z.string().trim().max(500).default(""),
    keywords: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    ogImageId: z.uuid().nullable().optional(),
    siteUrl: optionalUrl,
    twitterHandle: z.string().trim().max(60).optional(),
  }),
} as const;

export type SettingKey = keyof typeof SETTING_SCHEMAS;

export const SETTING_DEFAULTS: { [K in SettingKey]: z.infer<(typeof SETTING_SCHEMAS)[K]> } = {
  site: {
    name: "আবহ",
    tagline: "বহুমাত্রিক দৃষ্টিকোণ",
    logoId: null,
    copyright: "© ২০২৬ আবহ , সর্বস্বত্ব সংরক্ষিত",
    telegramUrl: "https://t.me/abohonews",
    telegramLabel: "টেলিগ্রামে যুক্ত হোন",
  },
  contact: {
    email: "info@aboho.net",
    phone: "",
    address: "৭/১০, ব্লক-এ, বসিলা সিটি ডেভলপার্স, মোহাম্মদপুর, ঢাকা- ১২০৭",
  },
  seo: {
    defaultTitle: "আবহ — বহুমাত্রিক দৃষ্টিকোণ",
    titleTemplate: "%s · আবহ",
    defaultDescription: "",
    keywords: [],
    ogImageId: null,
    siteUrl: "",
    twitterHandle: "",
  },
};

const PERMISSION_FOR: Record<SettingKey, "settings.manage" | "seo.manage"> = {
  site: "settings.manage",
  contact: "settings.manage",
  seo: "seo.manage",
};

export async function getAllSettings() {
  const rows = await prisma.setting.findMany();
  const out = { ...SETTING_DEFAULTS } as Record<SettingKey, Record<string, unknown>>;
  for (const row of rows) {
    if (row.key in SETTING_DEFAULTS) {
      out[row.key as SettingKey] = { ...SETTING_DEFAULTS[row.key as SettingKey], ...jsonObject(row.value) };
    }
  }
  return out as typeof SETTING_DEFAULTS;
}

export const SettingsRoutes = Router();

SettingsRoutes.get(
  "/",
  catchAsync(async (_req: Request, res: Response) => {
    const settings = await getAllSettings();
    const images = await lookupImages(
      [settings.site.logoId, settings.seo.ogImageId].filter((v): v is string => typeof v === "string"),
    );
    sendResponse(res, { message: "Settings", data: { ...settings, images: Object.fromEntries(images) } });
  }),
);

SettingsRoutes.put(
  "/:key",
  validateRequest({ params: z.object({ key: z.enum(["site", "contact", "seo"]) }) }),
  async (req, res, next) => requirePermission(PERMISSION_FOR[req.params["key"] as SettingKey])(req, res, next),
  catchAsync(async (req: Request<{ key: SettingKey }>, res: Response) => {
    const key = req.params.key;
    const value = await SETTING_SCHEMAS[key].parseAsync(req.body);
    const imageIds = Object.entries(value)
      .filter(([k, v]) => k.endsWith("Id") && typeof v === "string")
      .map(([, v]) => v as string);
    if (imageIds.length) {
      const found = await prisma.image.count({ where: { id: { in: imageIds } } });
      if (found !== imageIds.length) throw AppError.badRequest("A selected image no longer exists");
    }
    await prisma.setting.upsert({ where: { key }, update: { value: asJson(value) }, create: { key, value: asJson(value) } });
    await logActivity(req, { action: "update", entityType: "setting", entityId: key, entityLabel: `${key} settings` });
    notifyFrontend();
    sendResponse(res, { message: "Settings saved", data: (await getAllSettings())[key] });
  }),
);

// ─── SEO ─────────────────────────────────────────────────────────────────────

const seoBody = z.object({ seo: seoSchema.nullable() });
const idParams = z.object({ id: z.uuid() });

const seoScore = (seo: unknown, fallbackTitle: string, fallbackDescription: string | null) => {
  const value = jsonObject(seo);
  const title = (value["title"] as string | undefined) || fallbackTitle;
  const description = (value["description"] as string | undefined) || fallbackDescription || "";
  const issues: string[] = [];
  if (!value["title"]) issues.push("No custom SEO title (uses the page title)");
  if (!description) issues.push("No meta description");
  else if (description.length < 50) issues.push("Meta description is short (< 50 characters)");
  else if (description.length > 170) issues.push("Meta description is long (> 170 characters)");
  if (title.length > 65) issues.push("Title is long (> 65 characters)");
  if (!value["ogImageId"]) issues.push("No Open Graph image (uses the featured image)");
  return { effectiveTitle: title, effectiveDescription: description, issues, score: Math.max(0, 100 - issues.length * 20) };
};

export const SeoRoutes = Router();
SeoRoutes.use(requirePermission("seo.manage"));

SeoRoutes.get(
  "/overview",
  catchAsync(async (_req: Request, res: Response) => {
    const [pages, categories, contentTotal, missingDescription, missingSeo] = await Promise.all([
      prisma.page.findMany({ orderBy: { order: "asc" } }),
      prisma.category.findMany({ orderBy: [{ parentId: "asc" }, { order: "asc" }] }),
      prisma.content.count({ where: { status: "PUBLISHED" } }),
      prisma.content.count({ where: { status: "PUBLISHED", OR: [{ excerpt: null }, { excerpt: "" }] } }),
      prisma.content.count({ where: { status: "PUBLISHED", seo: { equals: Prisma.DbNull } } }),
    ]);
    const images = await lookupImages(
      [...pages, ...categories]
        .map((r) => jsonObject(r.seo)["ogImageId"])
        .filter((v): v is string => typeof v === "string"),
    );
    sendResponse(res, {
      message: "SEO overview",
      data: {
        pages: pages.map((p) => ({ id: p.id, key: p.key, title: p.title, path: p.path, seo: p.seo, ...seoScore(p.seo, p.title, p.description) })),
        categories: categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          parentId: c.parentId,
          seo: c.seo,
          ...seoScore(c.seo, c.name, c.description),
        })),
        content: { published: contentTotal, missingDescription, withoutCustomSeo: missingSeo },
        images: Object.fromEntries(images),
      },
    });
  }),
);

SeoRoutes.get(
  "/content",
  validateRequest({
    query: paginationQuerySchema.extend({
      search: z.string().trim().min(1).max(200).optional(),
      issues: z.stringbool().optional(),
    }),
  }),
  catchAsync(async (req: Request, res: Response) => {
    const query = validatedQuery<{ page: number; limit: number; search?: string; issues?: boolean }>(req);
    const where: Prisma.ContentWhereInput = {
      status: { in: ["PUBLISHED", "SCHEDULED"] },
      ...(query.search && { title: { contains: query.search, mode: "insensitive" } }),
    };
    const [items, total] = await prisma.$transaction([
      prisma.content.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        select: { id: true, type: true, title: true, slug: true, excerpt: true, seo: true, status: true },
        ...getPaginationArgs(query),
      }),
      prisma.content.count({ where }),
    ]);
    const rows = items
      .map((c) => ({ ...c, href: contentDetailPath(c.type, c.slug), ...seoScore(c.seo, c.title, c.excerpt) }))
      .filter((c) => !query.issues || c.issues.length > 0);
    sendResponse(res, { message: "Content SEO", data: rows, meta: buildPaginationMeta(total, query) });
  }),
);

const seoUpdate = (entity: "page" | "category" | "content") =>
  catchAsync(async (req: Request<{ id: string }, unknown, z.infer<typeof seoBody>>, res: Response) => {
    const ogImageId = req.body.seo?.ogImageId;
    if (ogImageId && !(await prisma.image.findUnique({ where: { id: ogImageId }, select: { id: true } }))) {
      throw AppError.badRequest("The selected Open Graph image no longer exists");
    }
    const seo = nullableJson(req.body.seo);
    const where = { id: req.params.id };
    const label =
      entity === "page"
        ? (await prisma.page.update({ where, data: { seo } })).title
        : entity === "category"
          ? (await prisma.category.update({ where, data: { seo } })).name
          : (await prisma.content.update({ where, data: { seo, updatedById: req.user?.id ?? null } })).title;
    await logActivity(req, { action: "update-seo", entityType: entity, entityId: req.params.id, entityLabel: label });
    notifyFrontend();
    sendResponse(res, { message: "SEO saved", data: { id: req.params.id, seo: req.body.seo } });
  });

SeoRoutes.patch("/pages/:id", validateRequest({ params: idParams, body: seoBody }), seoUpdate("page"));
SeoRoutes.patch("/categories/:id", validateRequest({ params: idParams, body: seoBody }), seoUpdate("category"));
SeoRoutes.patch("/content/:id", validateRequest({ params: idParams, body: seoBody }), seoUpdate("content"));
