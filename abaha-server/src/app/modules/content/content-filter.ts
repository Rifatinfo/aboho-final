import { Prisma } from "../../../generated/prisma/client.js";
import type { ContentType } from "../../../generated/prisma/enums.js";
import { jsonObject } from "../../utils/json.js";
import type { RouteFilter, SectionFilter } from "../structure/site-structure.js";

/** What placement rules look at on a content item. */
export interface MatchableContent {
  type: ContentType;
  subtype: string | null;
  data: Record<string, unknown>;
  categoryId: string | null;
  subcategoryId: string | null;
  authorSlug: string | null;
}

type DataCondition = string | number | boolean | { $exists: boolean };

function dataMatches(data: Record<string, unknown>, conditions: Record<string, unknown> | undefined): string | null {
  for (const [key, condition] of Object.entries(conditions ?? {})) {
    const value = data[key];
    const present = value !== undefined && value !== null && value !== "" && value !== false;
    if (condition && typeof condition === "object" && "$exists" in condition) {
      if ((condition as { $exists: boolean }).$exists !== present) {
        return (condition as { $exists: boolean }).$exists ? `needs “${key}” set` : `must not have “${key}” set`;
      }
    } else if (value !== condition) {
      return `needs ${key} = ${String(condition)}`;
    }
  }
  return null;
}

/** Why the content does not belong on a route, or null when it does. */
export function routeMismatch(content: MatchableContent, rawFilter: unknown): string | null {
  const filter = jsonObject(rawFilter) as RouteFilter & { types?: ContentType[] };
  if (filter.types?.length && !filter.types.includes(content.type)) return "this route shows other content types";
  if (filter.subtype && content.subtype !== filter.subtype) return `this route only shows the “${filter.subtype}” format/category`;
  if (filter.categoryId && content.categoryId !== filter.categoryId && content.subcategoryId !== filter.categoryId) {
    return "this route belongs to a different category";
  }
  const data = dataMatches(content.data, filter.data);
  return data ? `this route ${data}` : null;
}

/** Why the content does not belong in a section, or null when it does. */
export function sectionMismatch(
  content: MatchableContent,
  section: { allowedTypes: ContentType[]; filter: unknown },
): string | null {
  if (!section.allowedTypes.includes(content.type)) return "this section does not show this content type";
  const filter = jsonObject(section.filter) as SectionFilter;
  if (filter.subtype && content.subtype !== filter.subtype) return `this section only shows the “${filter.subtype}” format/category`;
  if (filter.authorSlug && content.authorSlug !== filter.authorSlug) return "this section only shows a specific author";
  if (filter.excludeAuthorSlug && content.authorSlug === filter.excludeAuthorSlug) return "this section excludes this author";
  const data = dataMatches(content.data, filter.data);
  return data ? `this section ${data}` : null;
}

// ─── The same rules as Prisma where-clauses (auto-fill queries) ──────────────

function dataWhere(conditions: Record<string, unknown> | undefined): Prisma.ContentWhereInput[] {
  return Object.entries(conditions ?? {}).map(([key, condition]) => {
    const c = condition as DataCondition;
    if (c && typeof c === "object" && "$exists" in c) {
      const missing: Prisma.ContentWhereInput = {
        OR: [
          { data: { path: [key], equals: Prisma.AnyNull } },
          { data: { path: [key], equals: "" } },
          { data: { path: [key], equals: false } },
        ],
      };
      return c.$exists ? { NOT: missing } : missing;
    }
    return { data: { path: [key], equals: c } };
  });
}

export function routeFilterWhere(rawFilter: unknown): Prisma.ContentWhereInput[] {
  const filter = jsonObject(rawFilter) as RouteFilter & { types?: ContentType[] };
  const where: Prisma.ContentWhereInput[] = [];
  if (filter.types?.length) where.push({ type: { in: filter.types } });
  if (filter.subtype) where.push({ subtype: filter.subtype });
  if (filter.categoryId) where.push({ OR: [{ categoryId: filter.categoryId }, { subcategoryId: filter.categoryId }] });
  where.push(...dataWhere(filter.data));
  return where;
}

export function sectionFilterWhere(rawFilter: unknown): Prisma.ContentWhereInput[] {
  const filter = jsonObject(rawFilter) as SectionFilter;
  const where: Prisma.ContentWhereInput[] = [];
  if (filter.subtype) where.push({ subtype: filter.subtype });
  if (filter.authorSlug) where.push({ author: { slug: filter.authorSlug } });
  if (filter.excludeAuthorSlug) where.push({ OR: [{ authorId: null }, { author: { slug: { not: filter.excludeAuthorSlug } } }] });
  where.push(...dataWhere(filter.data));
  return where;
}

/** Published (or scheduled and already due) — what the public site may show. */
export function liveContentWhere(now = new Date()): Prisma.ContentWhereInput {
  return {
    OR: [
      { status: "PUBLISHED", OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
      { status: "SCHEDULED", scheduledAt: { lte: now } },
    ],
  };
}
