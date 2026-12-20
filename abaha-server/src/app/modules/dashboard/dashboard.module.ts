import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import { ContentStatus } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import { ROLE_LABELS } from "../../constants/permissions.js";
import { requirePermission, requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { validateRequest, validatedQuery } from "../../middlewares/validate-request.js";
import { buildPaginationMeta, getPaginationArgs, paginationQuerySchema } from "../../utils/pagination.js";
import { getPermissionsForRole, roleHasPermission } from "../../utils/permissions.js";
import { sendResponse } from "../../utils/send-response.js";
import { CONTENT_TYPES } from "../content/content-types.js";
import { contentSummarySelect, toContentSummary } from "../content/content.mapper.js";
import { EDITORIALLY_VISIBLE } from "../content/content.service.js";
import { toMediaRef } from "../media/media.mapper.js";
import { userService } from "../user/user.service.js";

export const DashboardRoutes = Router();

// ─── Me ──────────────────────────────────────────────────────────────────────

DashboardRoutes.get(
  "/me",
  catchAsync(async (req: Request, res: Response) => {
    const me = requireUser(req);
    const [user, permissions] = await Promise.all([userService.getUserById(me.id), getPermissionsForRole(me.role)]);
    sendResponse(res, { message: "Current staff member", data: { ...user, roleLabel: ROLE_LABELS[user.role], permissions } });
  }),
);

// ─── Dashboard ───────────────────────────────────────────────────────────────

const DAY = 24 * 60 * 60 * 1000;

DashboardRoutes.get(
  "/dashboard",
  requirePermission("dashboard.view"),
  catchAsync(async (_req: Request, res: Response) => {
    const now = new Date();
    const since = new Date(now.getTime() - 29 * DAY);
    since.setUTCHours(0, 0, 0, 0);

    const [
      categories,
      subcategories,
      pages,
      sections,
      routes,
      statusCounts,
      typeCounts,
      media,
      authors,
      recentContent,
      upcoming,
      recentActivity,
      recentPages,
      published30,
      created30,
      byCategory,
    ] = await Promise.all([
      prisma.category.count({ where: { parentId: null } }),
      prisma.category.count({ where: { parentId: { not: null } } }),
      prisma.page.count(),
      prisma.pageSection.count(),
      prisma.pageRoute.count(),
      prisma.content.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.content.groupBy({ by: ["type"], _count: { _all: true } }),
      prisma.image.aggregate({ _count: { _all: true }, _sum: { size: true } }),
      prisma.author.count(),
      // Writers' pieces join the newsroom once their editor approves them.
      prisma.content.findMany({ where: EDITORIALLY_VISIBLE, select: contentSummarySelect, orderBy: { updatedAt: "desc" }, take: 8 }),
      prisma.content.findMany({
        where: { status: ContentStatus.SCHEDULED },
        select: contentSummarySelect,
        orderBy: { scheduledAt: "asc" },
        take: 5,
      }),
      prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
      prisma.page.findMany({ orderBy: { updatedAt: "desc" }, take: 7, select: { id: true, key: true, title: true, path: true, updatedAt: true, isVisible: true } }),
      prisma.content.findMany({ where: { publishedAt: { gte: since, lte: now }, status: ContentStatus.PUBLISHED }, select: { publishedAt: true } }),
      prisma.content.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
      prisma.category.findMany({
        where: { parentId: null },
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          _count: { select: { contents: true } },
          contents: { where: { status: ContentStatus.PUBLISHED }, select: { id: true } },
        },
      }),
    ]);

    // Pages the most recent section/placement edits touched count as "updated" too.
    const placementTouches = await prisma.contentPlacement.findMany({
      orderBy: { updatedAt: "desc" },
      take: 40,
      select: { updatedAt: true, section: { select: { page: { select: { id: true } } } } },
    });
    const lastTouch = new Map<string, Date>();
    for (const t of placementTouches) {
      const id = t.section.page.id;
      if (!lastTouch.has(id)) lastTouch.set(id, t.updatedAt);
    }
    const pagesUpdated = recentPages
      .map((p) => {
        const touched = lastTouch.get(p.id);
        return { ...p, updatedAt: touched && touched > p.updatedAt ? touched : p.updatedAt };
      })
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    const days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date(since.getTime() + i * DAY);
      return { date: date.toISOString().slice(0, 10), published: 0, created: 0 };
    });
    const bucket = (d: Date | null) => (d ? days.find((x) => x.date === d.toISOString().slice(0, 10)) : undefined);
    published30.forEach((c) => bucket(c.publishedAt) && (bucket(c.publishedAt)!.published += 1));
    created30.forEach((c) => bucket(c.createdAt) && (bucket(c.createdAt)!.created += 1));

    const status = Object.fromEntries(statusCounts.map((s) => [s.status, s._count._all])) as Record<string, number>;
    const totalContent = Object.values(status).reduce((a, b) => a + b, 0);

    sendResponse(res, {
      message: "Dashboard",
      data: {
        totals: {
          categories,
          subcategories,
          pages,
          sections,
          routes,
          content: totalContent,
          published: status["PUBLISHED"] ?? 0,
          drafts: status["DRAFT"] ?? 0,
          scheduled: status["SCHEDULED"] ?? 0,
          archived: status["ARCHIVED"] ?? 0,
          media: media._count._all,
          mediaSize: media._sum.size ?? 0,
          authors,
        },
        byType: CONTENT_TYPES.map((def) => ({
          type: def.type,
          label: def.label,
          labelBn: def.labelBn,
          count: typeCounts.find((t) => t.type === def.type)?._count._all ?? 0,
        })),
        byCategory: byCategory.map((c) => ({ id: c.id, name: c.name, total: c._count.contents, published: c.contents.length })),
        activityChart: days,
        recentContent: recentContent.map(toContentSummary),
        upcoming: upcoming.map(toContentSummary),
        recentActivity,
        recentPages: pagesUpdated,
      },
    });
  }),
);

// ─── Activity logs ───────────────────────────────────────────────────────────

const logsQuery = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  userId: z.uuid().optional(),
  action: z.string().trim().max(40).optional(),
  entityType: z.string().trim().max(40).optional(),
  entityId: z.string().trim().max(100).optional(),
  search: z.string().trim().min(1).max(200).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

DashboardRoutes.get(
  "/activity-logs",
  requirePermission("logs.view"),
  validateRequest({ query: logsQuery }),
  catchAsync(async (req: Request, res: Response) => {
    const query = validatedQuery<z.infer<typeof logsQuery>>(req);
    const where: Prisma.ActivityLogWhereInput = {
      ...(query.userId && { userId: query.userId }),
      ...(query.action && { action: query.action }),
      ...(query.entityType && { entityType: query.entityType }),
      ...(query.entityId && { entityId: query.entityId }),
      ...((query.from || query.to) && { createdAt: { ...(query.from && { gte: query.from }), ...(query.to && { lte: query.to }) } }),
      ...(query.search && {
        OR: [
          { entityLabel: { contains: query.search, mode: "insensitive" } },
          { userName: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    const [items, total, actions, entityTypes, users] = await prisma.$transaction([
      prisma.activityLog.findMany({ where, orderBy: { createdAt: query.sortOrder }, ...getPaginationArgs(query) }),
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({ distinct: ["action"], select: { action: true }, orderBy: { action: "asc" } }),
      prisma.activityLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
      prisma.activityLog.findMany({
        distinct: ["userId"],
        where: { userId: { not: null } },
        select: { userId: true, userName: true },
        orderBy: { userId: "asc" },
      }),
    ]);
    res.status(HttpStatus.OK).json({
      success: true,
      message: "Activity",
      data: items,
      meta: buildPaginationMeta(total, query),
      filters: { actions: actions.map((a) => a.action), entityTypes: entityTypes.map((e) => e.entityType), users },
    });
  }),
);

// ─── Notifications (recent activity by others) ───────────────────────────────

DashboardRoutes.get(
  "/notifications",
  catchAsync(async (req: Request, res: Response) => {
    const me = requireUser(req);
    const user = await prisma.user.findUnique({ where: { id: me.id }, select: { notificationsSeenAt: true } });
    const others: Prisma.ActivityLogWhereInput = {
      OR: [{ userId: null }, { userId: { not: me.id } }],
      action: { in: ["publish", "schedule", "unpublish", "delete", "create", "archive", "upload", "update"] },
    };
    const [items, unread, upcoming] = await Promise.all([
      prisma.activityLog.findMany({ where: others, orderBy: { createdAt: "desc" }, take: 15 }),
      prisma.activityLog.count({ where: { ...others, ...(user?.notificationsSeenAt && { createdAt: { gt: user.notificationsSeenAt } }) } }),
      prisma.content.findMany({
        where: { status: ContentStatus.SCHEDULED, scheduledAt: { lte: new Date(Date.now() + DAY) } },
        select: { id: true, title: true, scheduledAt: true },
        orderBy: { scheduledAt: "asc" },
        take: 5,
      }),
    ]);
    sendResponse(res, { message: "Notifications", data: { items, unread, upcoming, seenAt: user?.notificationsSeenAt ?? null } });
  }),
);

DashboardRoutes.post(
  "/notifications/read",
  catchAsync(async (req: Request, res: Response) => {
    await prisma.user.update({ where: { id: requireUser(req).id }, data: { notificationsSeenAt: new Date() } });
    sendResponse(res, { message: "Marked as read", data: null });
  }),
);

// ─── Global search ───────────────────────────────────────────────────────────

DashboardRoutes.get(
  "/search",
  validateRequest({ query: z.object({ q: z.string().trim().min(1).max(200) }) }),
  catchAsync(async (req: Request, res: Response) => {
    const { q } = validatedQuery<{ q: string }>(req);
    const me = requireUser(req);
    const contains = { contains: q, mode: "insensitive" as const };
    const [content, categories, pages, sections, routes, media, authors, users] = await Promise.all([
      prisma.content.findMany({
        where: { AND: [EDITORIALLY_VISIBLE, { OR: [{ title: contains }, { slug: contains }] }] },
        select: contentSummarySelect,
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
      prisma.category.findMany({ where: { OR: [{ name: contains }, { slug: contains }] }, take: 5 }),
      prisma.page.findMany({ where: { OR: [{ title: contains }, { path: contains }] }, take: 4 }),
      prisma.pageSection.findMany({ where: { name: contains }, include: { page: { select: { title: true } } }, take: 5 }),
      prisma.pageRoute.findMany({ where: { OR: [{ label: contains }, { path: contains }] }, take: 5 }),
      prisma.image.findMany({
        where: { OR: [{ originalName: contains }, { title: contains }, { alt: contains }] },
        take: 6,
        orderBy: { createdAt: "desc" },
      }),
      prisma.author.findMany({ where: { name: contains }, take: 4 }),
      (await roleHasPermission(me.role, "users.manage"))
        ? prisma.user.findMany({ where: { OR: [{ name: contains }, { email: contains }] }, select: { id: true, name: true, email: true, role: true }, take: 4 })
        : Promise.resolve([]),
    ]);
    sendResponse(res, {
      message: "Search results",
      data: {
        content: content.map(toContentSummary),
        categories: categories.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId, slug: c.slug })),
        pages: pages.map((p) => ({ id: p.id, title: p.title, path: p.path })),
        sections: sections.map((s) => ({ id: s.id, name: s.name, page: s.page.title })),
        routes: routes.map((r) => ({ id: r.id, label: r.label, path: r.path })),
        media: media.map((m) => ({ ...toMediaRef(m)!, originalName: m.originalName })),
        authors: authors.map((a) => ({ id: a.id, name: a.name })),
        users,
      },
    });
  }),
);

