import type { Prisma } from "../../../generated/prisma/client.js";
import { RouteKind } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { saveOrder } from "../../utils/reorder.js";
import { AppError } from "../../errors/app-error.js";
import { nullableJson } from "../../utils/json.js";
import { slugify } from "../../utils/slug.js";
import { contentSummarySelect, toContentSummary } from "../content/content.mapper.js";
import { SITE_STRUCTURE } from "./site-structure.js";
import type {
  CreateRouteBody,
  CreateSectionBody,
  ListRoutesQuery,
  ListSectionsQuery,
  ReorderBody,
  UpdatePageBody,
  UpdateRouteBody,
  UpdateSectionBody,
} from "./structure.validation.js";

/** The query parameter a page uses for its tabs (/video uses ?cat=, the rest ?tab=). */
export const tabParamFor = (pageKey: string) => SITE_STRUCTURE.find((p) => p.key === pageKey)?.tabParam ?? "tab";

/** Section keys that ship with the frontend. Custom sections are prefixed "custom-". */
export const isCoreSection = (pageKey: string, sectionKey: string) =>
  Boolean(SITE_STRUCTURE.find((p) => p.key === pageKey)?.sections.some((s) => s.key === sectionKey));

// ─── Pages ───────────────────────────────────────────────────────────────────

async function listPages() {
  const pages = await prisma.page.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { routes: true, sections: true } } },
  });
  const placementCounts = await prisma.contentPlacement.groupBy({
    by: ["sectionId"],
    _count: { _all: true },
  });
  const sections = await prisma.pageSection.findMany({ select: { id: true, pageId: true } });
  const byPage = new Map<string, number>();
  for (const row of placementCounts) {
    const pageId = sections.find((s) => s.id === row.sectionId)?.pageId;
    if (pageId) byPage.set(pageId, (byPage.get(pageId) ?? 0) + row._count._all);
  }
  return pages.map(({ _count, ...page }) => ({
    ...page,
    routeCount: _count.routes,
    sectionCount: _count.sections,
    placementCount: byPage.get(page.id) ?? 0,
  }));
}

async function getPage(id: string) {
  const page = await prisma.page.findUnique({
    where: { id },
    include: {
      routes: {
        orderBy: [{ order: "asc" }, { label: "asc" }],
        include: { category: { select: { id: true, name: true } }, _count: { select: { placements: true } } },
      },
      sections: { orderBy: { order: "asc" }, include: { _count: { select: { placements: true } } } },
    },
  });
  if (!page) throw AppError.notFound("Page not found");
  return {
    ...page,
    routes: page.routes.map(({ _count, ...r }) => ({ ...r, placementCount: _count.placements })),
    sections: page.sections.map(({ _count, ...s }) => ({
      ...s,
      placementCount: _count.placements,
      isCore: isCoreSection(page.key, s.key),
    })),
  };
}

async function updatePage(id: string, body: UpdatePageBody) {
  const page = await prisma.page.findUnique({ where: { id }, select: { key: true } });
  if (!page) throw AppError.notFound("Page not found");
  if (page.key === "home" && body.isVisible === false) throw AppError.badRequest("The home page cannot be hidden");
  await prisma.page.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.isVisible !== undefined && { isVisible: body.isVisible }),
      ...(body.order !== undefined && { order: body.order }),
      ...(body.seo !== undefined && { seo: nullableJson(body.seo) }),
    },
  });
  return getPage(id);
}

// ─── Routes ──────────────────────────────────────────────────────────────────

async function listRoutes(query: ListRoutesQuery) {
  const routes = await prisma.pageRoute.findMany({
    where: {
      ...(query.pageId && { pageId: query.pageId }),
      ...(query.kind && { kind: query.kind }),
      ...(query.search && {
        OR: [
          { label: { contains: query.search, mode: "insensitive" } },
          { path: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    },
    include: {
      page: { select: { id: true, key: true, title: true } },
      category: { select: { id: true, name: true, parentId: true } },
      _count: { select: { placements: true } },
    },
    orderBy: [{ page: { order: "asc" } }, { order: "asc" }, { label: "asc" }],
  });
  return routes.map(({ _count, ...r }) => ({ ...r, placementCount: _count.placements }));
}

async function createRoute(body: CreateRouteBody) {
  const page = await prisma.page.findUnique({ where: { id: body.pageId }, select: { id: true, key: true, path: true } });
  if (!page) throw AppError.badRequest("Page not found");
  if (body.key === "root" || body.key.startsWith("topic")) throw AppError.badRequest("This route key is reserved");
  const exists = await prisma.pageRoute.findUnique({ where: { pageId_key: { pageId: page.id, key: body.key } } });
  if (exists) throw AppError.conflict("This page already has a route with that key");

  const param = tabParamFor(page.key);
  const path = `${page.path}?${param}=${encodeURIComponent(body.key)}`;
  const order = body.order ?? ((await prisma.pageRoute.aggregate({ where: { pageId: page.id }, _max: { order: true } }))._max.order ?? 0) + 1;
  return prisma.pageRoute.create({
    data: {
      pageId: page.id,
      key: body.key,
      label: body.label,
      path,
      kind: RouteKind.TAB,
      query: { [param]: body.key },
      filter: nullableJson(body.filter),
      isActive: body.isActive,
      order,
    },
  });
}

async function updateRoute(id: string, body: UpdateRouteBody) {
  const route = await prisma.pageRoute.findUnique({ where: { id } });
  if (!route) throw AppError.notFound("Route not found");
  if (route.kind === RouteKind.TOPIC && (body.label !== undefined || body.filter !== undefined)) {
    throw AppError.badRequest("Topic routes follow their category: rename the category instead");
  }
  if (route.kind === RouteKind.ROOT && body.isActive === false) throw AppError.badRequest("A page's main route cannot be disabled");
  return prisma.pageRoute.update({
    where: { id },
    data: {
      ...(body.label !== undefined && { label: body.label }),
      ...(body.filter !== undefined && { filter: nullableJson(body.filter) }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
      ...(body.order !== undefined && { order: body.order }),
    },
  });
}

async function deleteRoute(id: string) {
  const route = await prisma.pageRoute.findUnique({ where: { id }, include: { page: { select: { key: true } } } });
  if (!route) throw AppError.notFound("Route not found");
  if (route.kind !== RouteKind.TAB) throw AppError.badRequest("Only tab routes can be deleted (topic routes follow their category)");
  const shipped = SITE_STRUCTURE.find((p) => p.key === route.page.key)?.routes.some((r) => r.key === route.key);
  if (shipped) throw AppError.badRequest("This route is part of the frontend; disable it instead of deleting it");
  await prisma.pageRoute.delete({ where: { id } });
  return route;
}

// ─── Sections ────────────────────────────────────────────────────────────────

async function listSections(query: ListSectionsQuery) {
  const sections = await prisma.pageSection.findMany({
    where: {
      ...(query.pageId && { pageId: query.pageId }),
      ...(query.type && { allowedTypes: { has: query.type } }),
    },
    include: { page: { select: { id: true, key: true, title: true, path: true } }, _count: { select: { placements: true } } },
    orderBy: [{ page: { order: "asc" } }, { order: "asc" }],
  });
  return sections.map(({ _count, ...s }) => ({ ...s, placementCount: _count.placements, isCore: isCoreSection(s.page.key, s.key) }));
}

async function getSection(id: string, routeId?: string) {
  const section = await prisma.pageSection.findUnique({
    where: { id },
    include: {
      page: { include: { routes: { orderBy: [{ order: "asc" }, { label: "asc" }] } } },
      placements: {
        where: routeId ? { routeId } : undefined,
        orderBy: [{ isPinned: "desc" }, { order: "asc" }],
        include: {
          route: { select: { id: true, key: true, label: true, path: true } },
          content: { select: contentSummarySelect },
        },
      },
    },
  });
  if (!section) throw AppError.notFound("Section not found");
  const { placements, page, ...rest } = section;
  return {
    ...rest,
    isCore: isCoreSection(page.key, section.key),
    page: { id: page.id, key: page.key, title: page.title, path: page.path, routes: page.routes },
    placements: placements.map(({ content, ...p }) => ({ ...p, content: toContentSummary(content) })),
  };
}

async function assertRouteKeysExist(pageId: string, routeKeys: string[]) {
  if (routeKeys.length === 0) return;
  const routes = await prisma.pageRoute.findMany({ where: { pageId, key: { in: routeKeys } }, select: { key: true } });
  const missing = routeKeys.filter((k) => !routes.some((r) => r.key === k));
  if (missing.length) throw AppError.badRequest(`Unknown route key(s) for this page: ${missing.join(", ")}`);
}

async function createSection(body: CreateSectionBody) {
  const page = await prisma.page.findUnique({ where: { id: body.pageId }, select: { id: true } });
  if (!page) throw AppError.badRequest("Page not found");
  await assertRouteKeysExist(page.id, body.routeKeys);
  const key = `custom-${body.key ?? (slugify(body.name).replace(/[^a-z0-9-]/g, "") || Date.now().toString(36))}`.slice(0, 80);
  const exists = await prisma.pageSection.findUnique({ where: { pageId_key: { pageId: page.id, key } } });
  if (exists) throw AppError.conflict("This page already has a section with that key");
  const order = body.order ?? ((await prisma.pageSection.aggregate({ where: { pageId: page.id }, _max: { order: true } }))._max.order ?? 0) + 1;
  const { pageId: _pageId, key: _key, filter, ...rest } = body;
  return prisma.pageSection.create({ data: { ...rest, pageId: page.id, key, order, filter: nullableJson(filter) } });
}

async function updateSection(id: string, body: UpdateSectionBody) {
  const section = await prisma.pageSection.findUnique({ where: { id } });
  if (!section) throw AppError.notFound("Section not found");
  if (body.routeKeys) await assertRouteKeysExist(section.pageId, body.routeKeys);
  const { filter, ...rest } = body;
  return prisma.pageSection.update({
    where: { id },
    data: { ...rest, ...(filter !== undefined && { filter: nullableJson(filter) }) } as Prisma.PageSectionUpdateInput,
  });
}

async function deleteSection(id: string) {
  const section = await prisma.pageSection.findUnique({ where: { id }, include: { page: { select: { key: true } } } });
  if (!section) throw AppError.notFound("Section not found");
  if (isCoreSection(section.page.key, section.key)) {
    throw AppError.badRequest("This section is part of the frontend design; hide it instead of deleting it");
  }
  await prisma.pageSection.delete({ where: { id } });
  return section;
}

async function reorderSections(body: ReorderBody) {
  await saveOrder("page_sections", body.items);
}

async function reorderRoutes(body: ReorderBody) {
  await saveOrder("page_routes", body.items);
}

// ─── The whole tree (placement wizard + site map) ────────────────────────────

async function getStructureTree() {
  const [pages, categories] = await Promise.all([
    prisma.page.findMany({
      orderBy: { order: "asc" },
      include: {
        routes: {
          orderBy: [{ order: "asc" }, { label: "asc" }],
          include: { _count: { select: { placements: true } } },
        },
        sections: { orderBy: { order: "asc" }, include: { _count: { select: { placements: true } } } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: { _count: { select: { contents: true, subContents: true } } },
    }),
  ]);
  return {
    pages: pages.map((page) => ({
      id: page.id,
      key: page.key,
      title: page.title,
      path: page.path,
      isVisible: page.isVisible,
      routes: page.routes.map(({ _count, ...r }) => ({ ...r, placementCount: _count.placements })),
      sections: page.sections.map(({ _count, ...s }) => ({
        ...s,
        placementCount: _count.placements,
        isCore: isCoreSection(page.key, s.key),
      })),
    })),
    categories: categories.map(({ _count, ...c }) => ({ ...c, contentCount: _count.contents + _count.subContents })),
  };
}

export const structureService = {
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
  getStructureTree,
};
