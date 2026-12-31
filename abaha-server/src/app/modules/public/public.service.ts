import type { Prisma } from "../../../generated/prisma/client.js";
import { ContentType, RouteKind, SectionSort, SectionSource } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { jsonObject } from "../../utils/json.js";
import type { SectionFilter } from "../structure/site-structure.js";
import { CONTENT_TYPES } from "../content/content-types.js";
import {
  liveContentWhere,
  routeFilterWhere,
  routeMismatch,
  sectionFilterWhere,
  sectionMismatch,
  containsVideo,
} from "../content/content-filter.js";
import {
  contentFullInclude,
  referencedImageIds,
  seoOut,
  toPublicCard,
  toPublicDetail,
  type ContentFullRecord,
  type PublicCard,
} from "../content/content.mapper.js";
import { lookupImages } from "../content/content.service.js";
import { mediaRefSelect, toMediaRef } from "../media/media.mapper.js";
import { buildMenuTree, menuItemInclude, type MenuNode } from "../menu/menu.module.js";
import { getAllSettings } from "../settings/settings.module.js";
import { shouldCountView, type ViewRequest } from "./view-counter.js";

const UNLIMITED = 60;

async function toCards(records: ContentFullRecord[]): Promise<PublicCard[]> {
  const images = await lookupImages(referencedImageIds(records));
  const now = new Date();
  return records.map((r) => toPublicCard(r, images, now));
}

type MatchableRecord = Pick<ContentFullRecord, "type" | "subtype" | "data" | "categoryId" | "subcategoryId"> & { author: { slug: string } | null };

const matchable = (record: MatchableRecord, hasVideo = false) => ({
  type: record.type,
  subtype: record.subtype,
  data: jsonObject(record.data),
  categoryId: record.categoryId,
  subcategoryId: record.subcategoryId,
  authorSlug: record.author?.slug ?? null,
  hasVideo,
});

function searchWhere(q: string): Prisma.ContentWhereInput {
  const contains = { contains: q, mode: "insensitive" as const };
  return {
    OR: [{ title: contains }, { excerpt: contains }, { subtitle: contains }, { category: { name: contains } }, { tags: { has: q } }],
  };
}

// ─── Site-wide data ──────────────────────────────────────────────────────────

const visibleTree = (nodes: MenuNode[]): MenuNode[] =>
  nodes
    .filter((n) => n.isVisible && n.targetLive && n.url)
    .map((n) => ({ ...n, children: visibleTree(n.children) }));

async function getSite() {
  const [settings, menus, categories, pages] = await Promise.all([
    getAllSettings(),
    prisma.menu.findMany({ include: { items: { include: menuItemInclude } } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: [{ order: "asc" }, { name: "asc" }] }),
    prisma.page.findMany({
      orderBy: { order: "asc" },
      include: { routes: { where: { isActive: true, kind: { not: RouteKind.TOPIC } }, orderBy: [{ order: "asc" }] } },
    }),
  ]);
  const images = await lookupImages(
    [settings.site.logoId, settings.seo.ogImageId, ...pages.map((p) => jsonObject(p.seo)["ogImageId"])].filter(
      (v): v is string => typeof v === "string",
    ),
  );

  const roots = categories.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);
  const tree = (c: (typeof categories)[number]): Record<string, unknown> => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    showInMenu: c.showInMenu,
    href: `/news?topic=${encodeURIComponent(c.slug)}`,
    children: childrenOf(c.id).map(tree),
  });

  return {
    settings: {
      site: { ...settings.site, logo: settings.site.logoId ? (images.get(settings.site.logoId) ?? null) : null },
      contact: settings.contact,
      seo: { ...settings.seo, ogImage: settings.seo.ogImageId ? (images.get(settings.seo.ogImageId) ?? null) : null },
    },
    menus: Object.fromEntries(menus.map((m) => [m.key, visibleTree(buildMenuTree(m.items))])),
    categories: roots.map(tree),
    pages: pages.map((p) => ({
      key: p.key,
      title: p.title,
      path: p.path,
      description: p.description,
      isVisible: p.isVisible,
      seo: seoOut(p.seo, images),
      tabs: p.routes.map((r) => ({ key: r.key, label: r.label, path: r.path, kind: r.kind, query: r.query })),
    })),
  };
}

// ─── Page composition ────────────────────────────────────────────────────────

export interface ComposeParams {
  /** Explicit route key, e.g. "report". */
  route?: string;
  /** Raw query values from the frontend URL (tab, cat, topic). */
  tab?: string;
  topic?: string;
  q?: string;
}

/**
 * Fills every section of a page for one route:
 *   1. items placed in that section on that route (pinned first, then by order),
 *      skipping placements that are hidden, outside their display window,
 *      unpublished, or that no longer match the section/route rules;
 *   2. for HYBRID/AUTO sections, the newest (or most viewed) live content that
 *      matches the section and route, not already shown higher on the page.
 */
async function composePage(pageKey: string, params: ComposeParams) {
  const now = new Date();
  const page = await prisma.page.findUnique({
    where: { key: pageKey },
    include: {
      routes: { where: { isActive: true } },
      sections: { where: { isVisible: true }, orderBy: { order: "asc" } },
    },
  });
  if (!page || !page.isVisible) throw AppError.notFound("Page not found");

  const root = page.routes.find((r) => r.kind === RouteKind.ROOT);
  if (!root) throw AppError.notFound("Page has no main route");
  let route = root;
  let unknownRoute = false;
  if (params.topic) {
    const topicRoute = page.routes.find((r) => r.kind === RouteKind.TOPIC && jsonObject(r.query)["topic"] === params.topic);
    if (topicRoute) route = topicRoute;
    else unknownRoute = true;
  } else if (params.route || params.tab) {
    const key = params.route ?? params.tab;
    const tabRoute = page.routes.find((r) => r.kind === RouteKind.TAB && r.key === key);
    if (tabRoute) route = tabRoute;
  }

  const q = params.q?.trim() || undefined;
  const active = page.sections
    .filter((s) => s.routeKeys.length === 0 || s.routeKeys.includes(route.key))
    .map((section) => ({ section, filter: jsonObject(section.filter) as SectionFilter, limit: section.maxItems ?? UNLIMITED }));

  // The database can be far away, so everything is read in a few parallel
  // queries instead of section by section. Automatic sections first read ids
  // only: enough of them to still fill up after skipping every item that the
  // sections above could already have shown.
  let above = 0;
  const [placements, ...candidates] = await Promise.all([
    unknownRoute || q
      ? Promise.resolve([])
      : prisma.contentPlacement.findMany({
          where: {
            sectionId: { in: active.map((a) => a.section.id) },
            routeId: route.id,
            isVisible: true,
            AND: [
              { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
              { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
            ],
            content: liveContentWhere(now),
          },
          orderBy: [{ isPinned: "desc" }, { order: "asc" }, { createdAt: "desc" }],
          select: {
            sectionId: true,
            order: true,
            content: {
              select: { id: true, type: true, subtype: true, data: true, categoryId: true, subcategoryId: true, author: { select: { slug: true } } },
            },
          },
        }),
    ...active.map(({ section, filter, limit }) => {
      const take = above + limit * 2;
      if (!filter.allowDuplicates) above += limit;
      if (unknownRoute || section.source === SectionSource.MANUAL) return Promise.resolve([]);
      return prisma.content.findMany({
        where: {
          AND: [
            liveContentWhere(now),
            { type: { in: section.allowedTypes } },
            ...sectionFilterWhere(section.filter),
            ...(filter.ignoreRouteFilter ? [] : routeFilterWhere(route.filter)),
            ...(q ? [searchWhere(q)] : []),
          ],
        },
        orderBy:
          section.sort === SectionSort.POPULAR
            ? [{ views: "desc" }, { publishedAt: "desc" }, { id: "desc" }]
            : [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "desc" }],
        take,
        select: { id: true },
      });
    }),
  ]);

  // Text-only sections: which of their placed stories have a video. Bodies are read
  // only for these few, so an article that later gets a video drops out on its own.
  const textOnly = new Set(active.filter((a) => a.filter.noVideo).map((a) => a.section.id));
  const checkIds = [...new Set(placements.filter((p) => textOnly.has(p.sectionId)).map((p) => p.content.id))];
  const withVideo = new Set(
    checkIds.length
      ? (await prisma.content.findMany({ where: { id: { in: checkIds } }, select: { id: true, type: true, subtype: true, videoUrl: true, body: true } }))
          .filter(containsVideo)
          .map((c) => c.id)
      : [],
  );

  const used = new Set<string>();
  const chosen = active.map(({ section, filter, limit }, index) => {
    const fits = ({ content: c }: (typeof placements)[number]) =>
      !sectionMismatch(matchable(c, withVideo.has(c.id)), section) && !routeMismatch(matchable(c), route.filter);
    if (filter.slots && limit !== UNLIMITED) {
      // Serial sections: a placement's position is its serial, one item per serial
      // (pinned first, then the newest placement); empty serials stay empty.
      const slots: (string | null)[] = Array.from({ length: limit }, () => null);
      for (const p of placements) {
        if (p.sectionId !== section.id || p.order < 0 || p.order >= limit || slots[p.order] || slots.includes(p.content.id) || !fits(p)) continue;
        slots[p.order] = p.content.id;
      }
      const ids = slots.filter((id): id is string => id !== null);
      if (!filter.allowDuplicates) ids.forEach((id) => used.add(id));
      return { key: section.key, name: section.name, ids, slots };
    }
    const ids = placements
      .filter((p) => p.sectionId === section.id)
      .slice(0, limit)
      .filter(fits)
      .map((p) => p.content.id);
    for (const { id } of candidates[index] ?? []) {
      if (ids.length >= limit) break;
      if (!ids.includes(id) && (filter.allowDuplicates || !used.has(id))) ids.push(id);
    }
    if (!filter.allowDuplicates) ids.forEach((id) => used.add(id));
    return { key: section.key, name: section.name, ids, slots: undefined as (string | null)[] | undefined };
  });

  const allRecords = await prisma.content.findMany({
    where: { id: { in: [...new Set(chosen.flatMap((c) => c.ids))] } },
    include: contentFullInclude,
  });
  const byId = new Map(allRecords.map((r) => [r.id, r]));
  const bySection = chosen.map(({ key, name, ids, slots }) => ({ key, name, slots, records: ids.flatMap((id) => byId.get(id) ?? []) }));
  const sections: Record<string, { key: string; name: string; items: PublicCard[]; total: number; slots?: (string | null)[] }> = {};

  const images = await lookupImages(referencedImageIds(allRecords));
  for (const s of bySection) {
    const items = s.records.map((r) => toPublicCard(r, images, now));
    sections[s.key] = { key: s.key, name: s.name, items, total: items.length };
    // Serial sections: the slug at each serial (null = empty), so the site knows where each item goes.
    if (s.slots) sections[s.key]!.slots = s.slots.map((id) => (id ? (byId.get(id)?.slug ?? null) : null));
  }

  return {
    page: { key: page.key, title: page.title, path: page.path, description: page.description },
    route: { key: route.key, label: route.label, path: route.path, kind: route.kind },
    unknownRoute,
    query: q ?? null,
    sections,
  };
}

// ─── Content ─────────────────────────────────────────────────────────────────

export interface ListParams {
  types?: ContentType[];
  subtype?: string;
  category?: string;
  author?: string;
  exclude?: string[];
  sort?: "latest" | "popular";
  limit: number;
  page: number;
  q?: string;
}

async function listContent(params: ListParams) {
  const now = new Date();
  const where: Prisma.ContentWhereInput = {
    AND: [
      liveContentWhere(now),
      ...(params.types?.length ? [{ type: { in: params.types } }] : []),
      ...(params.subtype ? [{ subtype: params.subtype }] : []),
      ...(params.category
        ? [{ OR: [{ category: { slug: params.category } }, { subcategory: { slug: params.category } }] }]
        : []),
      ...(params.author ? [{ author: { slug: params.author } }] : []),
      ...(params.exclude?.length ? [{ slug: { notIn: params.exclude } }] : []),
      ...(params.q ? [searchWhere(params.q)] : []),
    ],
  };
  const [records, total] = await Promise.all([
    prisma.content.findMany({
      where,
      include: contentFullInclude,
      orderBy: params.sort === "popular" ? [{ views: "desc" }] : [{ publishedAt: { sort: "desc", nulls: "last" } }],
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    }),
    prisma.content.count({ where }),
  ]);
  return { items: await toCards(records), total };
}

async function listSlugs(types?: ContentType[]) {
  const rows = await prisma.content.findMany({
    where: { AND: [liveContentWhere(), ...(types?.length ? [{ type: { in: types } }] : [])] },
    select: { slug: true, type: true, updatedAt: true },
    orderBy: { publishedAt: "desc" },
    take: 5000,
  });
  return rows;
}

const live = (extra: Prisma.ContentWhereInput[]): Prisma.ContentWhereInput => ({ AND: [liveContentWhere(), ...extra] });

/** One item for a detail page, with the lists the detail pages show around it. */
async function getContentDetail(slug: string, types?: ContentType[]) {
  let record = await prisma.content.findFirst({
    where: live([{ slug }, ...(types?.length ? [{ type: { in: types } }] : [])]),
    include: contentFullInclude,
  });
  if (!record) throw AppError.notFound("Content not found");

  // A byline typed as text that matches an author profile gets that profile
  // (photo, designation, "more by this author") on the page.
  const typedName = record.authorName?.trim().normalize("NFC");
  if (!record.author && typedName) {
    const profile = await prisma.author.findFirst({
      where: { isActive: true, name: { equals: typedName, mode: "insensitive" } },
      include: { avatar: { select: mediaRefSelect } },
    });
    if (profile) record = { ...record, author: profile, authorId: profile.id };
  }

  const notSelf = { id: { not: record.id } };
  const orderLatest = [{ publishedAt: { sort: "desc" as const, nulls: "last" as const } }];
  const [sameCategory, sameType, popular, sameSubtype, byAuthor] = await Promise.all([
    record.categoryId
      ? prisma.content.findMany({
          where: live([notSelf, { type: record.type }, { categoryId: record.categoryId }]),
          include: contentFullInclude,
          orderBy: orderLatest,
          take: 8,
        })
      : Promise.resolve([]),
    prisma.content.findMany({ where: live([notSelf, { type: record.type }]), include: contentFullInclude, orderBy: orderLatest, take: 12 }),
    prisma.content.findMany({
      where: live([notSelf, { type: record.type }]),
      include: contentFullInclude,
      orderBy: [{ views: "desc" }],
      take: 6,
    }),
    record.subtype
      ? prisma.content.findMany({
          where: live([notSelf, { type: record.type }, { subtype: record.subtype }]),
          include: contentFullInclude,
          orderBy: orderLatest,
          take: 8,
        })
      : Promise.resolve([]),
    record.authorId
      ? prisma.content.findMany({
          where: live([notSelf, { authorId: record.authorId }]),
          include: contentFullInclude,
          orderBy: orderLatest,
          take: 6,
        })
      : Promise.resolve([]),
  ]);

  const related = [...sameCategory, ...sameType.filter((c) => !sameCategory.some((s) => s.id === c.id))].slice(0, 8);
  const all = [record, ...related, ...popular, ...sameSubtype, ...byAuthor, ...sameType];
  const images = await lookupImages(referencedImageIds(all));
  const now = new Date();
  const cards = (list: ContentFullRecord[]) => list.map((r) => toPublicCard(r, images, now));
  return {
    item: toPublicDetail(record, images, now),
    related: cards(related),
    popular: cards(popular),
    sameSubtype: cards(sameSubtype),
    sameType: cards(sameType),
    byAuthor: cards(byAuthor),
  };
}

/**
 * Counts a page view unless the same visitor already viewed the item recently
 * or the request is from a bot (see view-counter.ts). Always returns the
 * current total so the page can show an up-to-date number.
 */
async function recordView(slug: string, visit: Omit<ViewRequest, "contentId">) {
  const content = await prisma.content.findFirst({ where: { slug, ...liveContentWhere() }, select: { id: true, views: true } });
  if (!content) throw AppError.notFound("Content not found");
  if (!shouldCountView({ ...visit, contentId: content.id })) return { views: content.views, counted: false };
  // Raw SQL because a Prisma update would also bump updatedAt, and the editor
  // would then reject the next save as "changed by someone else".
  const [row] = await prisma.$queryRaw<{ views: number }[]>`
    UPDATE "contents" SET "views" = "views" + 1 WHERE "id" = ${content.id}::uuid RETURNING "views"`;
  return { views: row?.views ?? content.views + 1, counted: true };
}

// ─── Authors ─────────────────────────────────────────────────────────────────

async function listAuthors() {
  const authors = await prisma.author.findMany({
    where: { isActive: true },
    include: { avatar: { select: mediaRefSelect } },
    orderBy: [{ order: "asc" }, { name: "asc" }],
  });
  const latest = await Promise.all(
    authors.map((a) =>
      prisma.content.findFirst({
        where: live([{ authorId: a.id }, { type: ContentType.OPINION }]),
        orderBy: { publishedAt: "desc" },
        select: { title: true, slug: true },
      }),
    ),
  );
  return authors.map((a, i) => ({
    id: a.id,
    slug: a.slug,
    name: a.name,
    designation: a.designation,
    column: a.column,
    bio: a.bio,
    avatar: toMediaRef(a.avatar),
    isColumnist: Boolean(a.column),
    latest: latest[i] ?? null,
  }));
}

async function getAuthor(slug: string) {
  const author = await prisma.author.findFirst({ where: { slug, isActive: true }, include: { avatar: { select: mediaRefSelect } } });
  if (!author) throw AppError.notFound("Author not found");
  const [writings, talks] = await Promise.all([
    prisma.content.findMany({
      where: live([{ authorId: author.id }, { type: { not: ContentType.VIDEO_OPINION } }]),
      include: contentFullInclude,
      orderBy: { publishedAt: "desc" },
      take: 60,
    }),
    prisma.content.findMany({
      where: live([
        { type: ContentType.VIDEO_OPINION },
        { OR: [{ authorId: author.id }, { data: { path: ["speaker"], equals: author.name } }] },
      ]),
      include: contentFullInclude,
      orderBy: { publishedAt: "desc" },
      take: 30,
    }),
  ]);
  return {
    author: {
      id: author.id,
      slug: author.slug,
      name: author.name,
      designation: author.designation,
      column: author.column,
      bio: author.bio,
      avatar: toMediaRef(author.avatar),
      isColumnist: Boolean(author.column),
    },
    writings: await toCards(writings),
    talks: await toCards(talks),
  };
}

export const publicService = {
  getSite,
  composePage,
  listContent,
  listSlugs,
  getContentDetail,
  recordView,
  listAuthors,
  getAuthor,
  contentTypes: () => CONTENT_TYPES.map((d) => ({ type: d.type, label: d.label, labelBn: d.labelBn, detailPath: d.detailPath })),
};
