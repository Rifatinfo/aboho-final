import type { Prisma } from "../../../generated/prisma/client.js";
import { RouteKind } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { jsonObject } from "../../utils/json.js";
import type { SectionFilter } from "../structure/site-structure.js";
import { containsVideo, routeMismatch, sectionMismatch, type MatchableContent } from "./content-filter.js";
import type { PlacementCheckBody, PlacementInput, ReorderPlacementsBody, UpdatePlacementBody } from "./content.validation.js";

export async function toMatchable(input: {
  type: MatchableContent["type"];
  subtype?: string | null;
  data?: Record<string, unknown> | unknown;
  categoryId?: string | null;
  subcategoryId?: string | null;
  authorId?: string | null;
  videoUrl?: string | null;
  body?: unknown;
  /** Set by the editor from its unsaved form; otherwise worked out from the fields above. */
  hasVideo?: boolean;
}): Promise<MatchableContent> {
  const author = input.authorId
    ? await prisma.author.findUnique({ where: { id: input.authorId }, select: { slug: true } })
    : null;
  return {
    type: input.type,
    subtype: input.subtype ?? null,
    data: jsonObject(input.data),
    categoryId: input.categoryId ?? null,
    subcategoryId: input.subcategoryId ?? null,
    authorSlug: author?.slug ?? null,
    hasVideo: (input.hasVideo ?? false) || containsVideo({ type: input.type, subtype: input.subtype, videoUrl: input.videoUrl, body: input.body }),
  };
}

const sectionSelect = {
  id: true,
  key: true,
  name: true,
  pageId: true,
  allowedTypes: true,
  routeKeys: true,
  filter: true,
  maxItems: true,
  isVisible: true,
  source: true,
} as const;

/** A section whose positions are fixed serials (1 … maxItems), one item each. */
export const isSlotSection = (section: { filter: unknown; maxItems: number | null }) =>
  section.maxItems !== null && (jsonObject(section.filter) as SectionFilter).slots === true;

/**
 * Checks every requested placement against the structure rules: the route and
 * section must belong to the same page, the section must appear on that route,
 * accept the content type and its filters, and the route's own filter (tab
 * format, region, category) must match the content. Throws a 400 listing every
 * problem so nothing is ever sent to an unrelated page or section.
 */
export async function assertValidPlacements(content: MatchableContent, placements: PlacementInput[]): Promise<void> {
  if (placements.length === 0) return;
  const seen = new Set<string>();
  const [sections, routes] = await Promise.all([
    prisma.pageSection.findMany({ where: { id: { in: placements.map((p) => p.sectionId) } }, select: sectionSelect }),
    prisma.pageRoute.findMany({
      where: { id: { in: placements.map((p) => p.routeId) } },
      select: { id: true, key: true, label: true, pageId: true, filter: true, isActive: true },
    }),
  ]);

  const errors: { path: string; message: string }[] = [];
  placements.forEach((p, index) => {
    const path = `placements.${index}`;
    const section = sections.find((s) => s.id === p.sectionId);
    const route = routes.find((r) => r.id === p.routeId);
    if (!section || !route) {
      errors.push({ path, message: "The selected route or section no longer exists" });
      return;
    }
    const key = `${p.sectionId}:${p.routeId}`;
    if (seen.has(key)) {
      errors.push({ path, message: `“${section.name}” on “${route.label}” is selected twice` });
      return;
    }
    seen.add(key);
    if (section.pageId !== route.pageId) {
      errors.push({ path, message: `“${section.name}” is not a section of the page that “${route.label}” belongs to` });
      return;
    }
    if (section.routeKeys.length > 0 && !section.routeKeys.includes(route.key)) {
      errors.push({ path, message: `“${section.name}” does not appear on “${route.label}”` });
      return;
    }
    const sectionProblem = sectionMismatch(content, section);
    if (sectionProblem) errors.push({ path, message: `“${section.name}”: ${sectionProblem}` });
    const routeProblem = routeMismatch(content, route.filter);
    if (routeProblem) errors.push({ path, message: `“${route.label}”: ${routeProblem}` });
    if (p.startsAt && p.endsAt && p.endsAt <= p.startsAt) errors.push({ path, message: "The display window ends before it starts" });
    if (isSlotSection(section) && p.order >= section.maxItems!) {
      errors.push({ path, message: `“${section.name}”: choose a serial from 1 to ${section.maxItems}` });
    }
  });
  if (errors.length) throw AppError.badRequest("Some placements are not valid for this content", errors);
}

/** Replaces the content's placements with the given list (in a transaction). */
export async function replacePlacements(tx: Prisma.TransactionClient, contentId: string, placements: PlacementInput[]) {
  const keep = placements.map((p) => ({ sectionId: p.sectionId, routeId: p.routeId }));
  await tx.contentPlacement.deleteMany({
    where: { contentId, NOT: keep.length ? { OR: keep } : undefined },
  });
  // A serial holds one item: taking it moves the item that had it out of the section.
  const slotSections = placements.length
    ? await tx.pageSection.findMany({ where: { id: { in: placements.map((p) => p.sectionId) } }, select: { id: true, filter: true, maxItems: true } })
    : [];
  for (const p of placements) {
    const section = slotSections.find((s) => s.id === p.sectionId);
    if (!section || !isSlotSection(section)) continue;
    await tx.contentPlacement.deleteMany({
      where: { sectionId: p.sectionId, routeId: p.routeId, order: p.order, contentId: { not: contentId } },
    });
  }
  for (const p of placements) {
    const data = {
      order: p.order,
      isPinned: p.isPinned,
      isVisible: p.isVisible,
      startsAt: p.startsAt ?? null,
      endsAt: p.endsAt ?? null,
    };
    await tx.contentPlacement.upsert({
      where: { contentId_sectionId_routeId: { contentId, sectionId: p.sectionId, routeId: p.routeId } },
      update: data,
      create: { ...data, contentId, sectionId: p.sectionId, routeId: p.routeId },
    });
  }
}

/**
 * For the placement wizard: every page with its routes and sections, each
 * marked eligible or not (with the reason) for this content. Topic routes are
 * only listed for the content's own category/subcategory.
 */
export async function placementOptions(input: PlacementCheckBody) {
  const content = await toMatchable(input);
  const [pages, current, slotted] = await Promise.all([
    prisma.page.findMany({
      orderBy: { order: "asc" },
      include: {
        routes: { where: { isActive: true }, orderBy: [{ order: "asc" }, { label: "asc" }] },
        sections: { orderBy: { order: "asc" }, select: { ...sectionSelect, description: true, layout: true, order: true, sort: true } },
      },
    }),
    input.contentId
      ? prisma.contentPlacement.groupBy({ by: ["sectionId", "routeId"], where: { contentId: { not: input.contentId } }, _count: { _all: true } })
      : prisma.contentPlacement.groupBy({ by: ["sectionId", "routeId"], _count: { _all: true } }),
    // Who holds each serial of the serial sections (other content only).
    prisma.contentPlacement.findMany({
      where: {
        section: { filter: { path: ["slots"], equals: true } },
        ...(input.contentId && { contentId: { not: input.contentId } }),
      },
      orderBy: [{ isPinned: "desc" }, { order: "asc" }, { createdAt: "desc" }],
      select: { sectionId: true, routeId: true, order: true, content: { select: { title: true } } },
    }),
  ]);
  const occupancy = new Map(current.map((row) => [`${row.sectionId}:${row.routeId}`, row._count._all]));
  const holders = (section: { id: string; filter: unknown; maxItems: number | null }, routeId: string) => {
    if (!isSlotSection(section)) return null;
    const slots: (string | null)[] = Array.from({ length: section.maxItems! }, () => null);
    for (const p of slotted) {
      if (p.sectionId === section.id && p.routeId === routeId && p.order >= 0 && p.order < slots.length && !slots[p.order]) slots[p.order] = p.content.title;
    }
    return slots;
  };

  return pages.map((page) => {
    const routes = page.routes
      .filter((r) => r.kind !== RouteKind.TOPIC || r.categoryId === content.categoryId || r.categoryId === content.subcategoryId)
      .map((route) => {
        const routeProblem = routeMismatch(content, route.filter);
        const sections = page.sections
          .filter((s) => s.routeKeys.length === 0 || s.routeKeys.includes(route.key))
          .map((section) => {
            const problem = routeProblem ?? sectionMismatch(content, section);
            const used = occupancy.get(`${section.id}:${route.id}`) ?? 0;
            return {
              id: section.id,
              key: section.key,
              name: section.name,
              description: section.description,
              layout: section.layout,
              source: section.source,
              maxItems: section.maxItems,
              isVisible: section.isVisible,
              placedCount: used,
              isFull: section.maxItems !== null && used >= section.maxItems,
              /** Serial sections: the title holding each serial (null = free). */
              slots: holders(section, route.id),
              eligible: problem === null,
              reason: problem,
            };
          });
        return {
          id: route.id,
          key: route.key,
          label: route.label,
          path: route.path,
          kind: route.kind,
          eligible: routeProblem === null && sections.some((s) => s.eligible),
          reason: routeProblem,
          sections,
        };
      });
    return {
      id: page.id,
      key: page.key,
      title: page.title,
      path: page.path,
      isVisible: page.isVisible,
      eligible: routes.some((r) => r.eligible),
      routes,
    };
  });
}

/** Adds one content item to one section/route (from the section's side). New items go first. */
export async function addPlacement(input: { contentId: string; sectionId: string; routeId: string; isPinned: boolean }) {
  const content = await prisma.content.findUnique({ where: { id: input.contentId } });
  if (!content) throw AppError.notFound("Content not found");
  const placement = { sectionId: input.sectionId, routeId: input.routeId, order: 0, isPinned: input.isPinned, isVisible: true };
  await assertValidPlacements(await toMatchable(content), [placement]);
  const section = await prisma.pageSection.findUnique({ where: { id: input.sectionId }, select: { filter: true, maxItems: true } });
  if (section && isSlotSection(section)) {
    // Serial sections: the first free serial; the others keep theirs.
    const taken = await prisma.contentPlacement.findMany({
      where: { sectionId: input.sectionId, routeId: input.routeId, contentId: { not: input.contentId } },
      select: { order: true },
    });
    const free = Array.from({ length: section.maxItems! }, (_, i) => i).find((i) => !taken.some((t) => t.order === i));
    if (free === undefined) throw AppError.badRequest(`All ${section.maxItems} serials are taken. Remove one, or give the article a serial in its editor.`);
    return prisma.contentPlacement.upsert({
      where: { contentId_sectionId_routeId: { contentId: input.contentId, sectionId: input.sectionId, routeId: input.routeId } },
      update: { order: free, isPinned: input.isPinned, isVisible: true },
      create: { ...placement, order: free, contentId: input.contentId },
      include: { content: { select: { id: true, title: true } }, section: { select: { name: true } } },
    });
  }
  return prisma.$transaction(async (tx) => {
    await tx.contentPlacement.updateMany({ where: { sectionId: input.sectionId, routeId: input.routeId }, data: { order: { increment: 1 } } });
    return tx.contentPlacement.upsert({
      where: { contentId_sectionId_routeId: { contentId: input.contentId, sectionId: input.sectionId, routeId: input.routeId } },
      update: { order: 0, isPinned: input.isPinned, isVisible: true },
      create: { ...placement, contentId: input.contentId },
      include: { content: { select: { id: true, title: true } }, section: { select: { name: true } } },
    });
  });
}

export async function reorderPlacements(body: ReorderPlacementsBody) {
  await prisma.$transaction(
    body.items.map((item) =>
      prisma.contentPlacement.update({
        where: { id: item.id, sectionId: body.sectionId, routeId: body.routeId },
        data: { order: item.order, ...(item.isPinned !== undefined && { isPinned: item.isPinned }) },
      }),
    ),
  );
}

export async function updatePlacement(id: string, body: UpdatePlacementBody) {
  if (body.startsAt && body.endsAt && body.endsAt <= body.startsAt) {
    throw AppError.badRequest("The display window ends before it starts");
  }
  return prisma.contentPlacement.update({
    where: { id },
    data: body,
    include: { content: { select: { id: true, title: true } }, section: { select: { name: true } } },
  });
}

export async function deletePlacement(id: string) {
  return prisma.contentPlacement.delete({
    where: { id },
    include: { content: { select: { id: true, title: true } }, section: { select: { name: true } } },
  });
}
