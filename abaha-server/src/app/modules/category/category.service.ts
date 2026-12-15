import type { Category, Prisma } from "../../../generated/prisma/client.js";
import { nullableJson } from "../../utils/json.js";
import { RouteKind } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { saveOrder } from "../../utils/reorder.js";
import { AppError } from "../../errors/app-error.js";
import { uniqueSlug } from "../../utils/slug.js";
import type {
  CreateCategoryBody,
  DeleteCategoryQuery,
  ListCategoriesQuery,
  ReorderCategoriesBody,
  UpdateCategoryBody,
} from "./category.validation.js";

/** The page whose topic routes represent categories (/news?topic=<slug>). */
export const TOPIC_PAGE_KEY = "news";

export const topicPath = (slug: string) => `/news?topic=${encodeURIComponent(slug)}`;

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  isActive: boolean;
  showInMenu: boolean;
  seo: unknown;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  path: string;
  contentCount: number;
  childCount: number;
  createdAt: Date;
  updatedAt: Date;
}

type CategoryWithCounts = Category & {
  parent: { id: string; name: string } | null;
  _count: { contents: number; subContents: number; children: number };
};

const include = {
  parent: { select: { id: true, name: true } },
  _count: { select: { contents: true, subContents: true, children: true } },
} as const;

function toResponse(category: CategoryWithCounts): CategoryResponse {
  const { _count, ...rest } = category;
  return {
    ...rest,
    path: topicPath(category.slug),
    contentCount: _count.contents + _count.subContents,
    childCount: _count.children,
  };
}

/**
 * Keeps the category's frontend topic route (/news?topic=<slug>) in step with
 * the category: created with it, renamed with it, removed with it.
 */
async function syncTopicRoute(tx: Prisma.TransactionClient, category: Category) {
  const page = await tx.page.findUnique({ where: { key: TOPIC_PAGE_KEY }, select: { id: true } });
  if (!page) return;
  const key = `topic:${category.id}`;
  const data = {
    label: category.name,
    path: topicPath(category.slug),
    kind: RouteKind.TOPIC,
    query: { topic: category.slug },
    filter: { categoryId: category.id },
    isActive: category.isActive,
    order: 1000 + category.order,
    categoryId: category.id,
  };
  await tx.pageRoute.upsert({
    where: { pageId_key: { pageId: page.id, key } },
    update: data,
    create: { ...data, pageId: page.id, key },
  });
}

async function assertNoDuplicateName(name: string, parentId: string | null, exceptId?: string) {
  const duplicate = await prisma.category.findFirst({
    where: { name: { equals: name, mode: "insensitive" }, parentId, ...(exceptId && { NOT: { id: exceptId } }) },
    select: { id: true },
  });
  if (duplicate) {
    throw AppError.conflict(parentId ? "This category already has a subcategory with that name" : "A main category with that name already exists");
  }
}

/** Rejects moving a category under itself or one of its own descendants. */
async function assertValidParent(id: string | null, parentId: string | null | undefined) {
  if (!parentId) return;
  const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { id: true } });
  if (!parent) throw AppError.badRequest("The parent category does not exist");
  if (!id) return;
  let cursor: string | null = parentId;
  while (cursor) {
    if (cursor === id) throw AppError.badRequest("A category cannot be placed under itself or its own subcategory");
    const next: { parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: cursor },
      select: { parentId: true },
    });
    cursor = next?.parentId ?? null;
  }
}

const slugTaken = (exceptId?: string) => async (slug: string) =>
  Boolean(await prisma.category.findFirst({ where: { slug, ...(exceptId && { NOT: { id: exceptId } }) }, select: { id: true } }));

async function listCategories(query: ListCategoriesQuery): Promise<CategoryResponse[]> {
  const where: Prisma.CategoryWhereInput = {
    ...(query.level === "root" && { parentId: null }),
    ...(query.level === "sub" && { parentId: { not: null } }),
    ...(query.parentId && { parentId: query.parentId }),
    ...(query.status !== "all" && { isActive: query.status === "active" }),
    ...(query.search && {
      OR: [
        { name: { contains: query.search, mode: "insensitive" } },
        { slug: { contains: query.search, mode: "insensitive" } },
      ],
    }),
  };
  const categories = await prisma.category.findMany({ where, include, orderBy: [{ order: "asc" }, { name: "asc" }] });
  return categories.map(toResponse);
}

async function getCategory(id: string): Promise<CategoryResponse & { children: CategoryResponse[] }> {
  const category = await prisma.category.findUnique({ where: { id }, include });
  if (!category) throw AppError.notFound("Category not found");
  const children = await prisma.category.findMany({ where: { parentId: id }, include, orderBy: { order: "asc" } });
  return { ...toResponse(category), children: children.map(toResponse) };
}

async function createCategory(body: CreateCategoryBody): Promise<CategoryResponse> {
  const parentId = body.parentId ?? null;
  await assertValidParent(null, parentId);
  await assertNoDuplicateName(body.name, parentId);
  const slug = body.slug ?? (await uniqueSlug(body.name, slugTaken()));
  if (body.slug && (await slugTaken()(body.slug))) throw AppError.conflict("Another category already uses this slug");

  const order =
    body.order ??
    ((await prisma.category.aggregate({ where: { parentId }, _max: { order: true } }))._max.order ?? -1) + 1;

  const created = await prisma.$transaction(async (tx) => {
    const category = await tx.category.create({
      data: {
        name: body.name,
        slug,
        description: body.description ?? null,
        parentId,
        order,
        isActive: body.isActive,
        showInMenu: body.showInMenu,
        seo: nullableJson(body.seo),
      },
    });
    await syncTopicRoute(tx, category);
    return category;
  });
  return getCategory(created.id);
}

async function updateCategory(id: string, body: UpdateCategoryBody): Promise<CategoryResponse> {
  const current = await prisma.category.findUnique({ where: { id } });
  if (!current) throw AppError.notFound("Category not found");

  const parentId = body.parentId === undefined ? current.parentId : body.parentId;
  if (body.parentId !== undefined) await assertValidParent(id, parentId);
  if (body.name !== undefined || body.parentId !== undefined) {
    await assertNoDuplicateName(body.name ?? current.name, parentId, id);
  }
  if (body.slug && body.slug !== current.slug && (await slugTaken(id)(body.slug))) {
    throw AppError.conflict("Another category already uses this slug");
  }

  await prisma.$transaction(async (tx) => {
    const category = await tx.category.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.slug !== undefined && { slug: body.slug }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.parentId !== undefined && { parentId }),
        ...(body.order !== undefined && { order: body.order }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
        ...(body.showInMenu !== undefined && { showInMenu: body.showInMenu }),
        ...(body.seo !== undefined && { seo: nullableJson(body.seo) }),
      },
    });
    await syncTopicRoute(tx, category);
  });
  return getCategory(id);
}

async function reorderCategories(body: ReorderCategoriesBody): Promise<void> {
  await saveOrder("categories", body.items);
  // Topic routes follow their category's order (see syncTopicRoute).
  await prisma.$executeRaw`
    UPDATE "page_routes" AS r SET "order" = 1000 + c."order" FROM "categories" AS c
    WHERE r."category_id" = c."id" AND r."kind" = 'TOPIC'`;
}

/**
 * Deleting is refused while subcategories exist. Content in the category is
 * either moved to `reassignTo` or, with `force`, left without a category.
 */
async function deleteCategory(id: string, query: DeleteCategoryQuery): Promise<Category> {
  const category = await prisma.category.findUnique({ where: { id }, include });
  if (!category) throw AppError.notFound("Category not found");
  if (category._count.children > 0) {
    throw AppError.conflict("Delete or move this category's subcategories first");
  }
  const contentCount = category._count.contents + category._count.subContents;
  if (contentCount > 0 && !query.reassignTo && !query.force) {
    throw AppError.conflict(
      `${contentCount} content item${contentCount === 1 ? " is" : "s are"} assigned to this category. Reassign them or delete anyway.`,
    );
  }
  if (query.reassignTo) {
    if (query.reassignTo === id) throw AppError.badRequest("Choose a different category to move the content to");
    const target = await prisma.category.findUnique({ where: { id: query.reassignTo }, select: { id: true, parentId: true } });
    if (!target) throw AppError.badRequest("The category to move content to does not exist");
  }

  await prisma.$transaction(async (tx) => {
    if (query.reassignTo) {
      await tx.content.updateMany({ where: { categoryId: id }, data: { categoryId: query.reassignTo } });
      await tx.content.updateMany({ where: { subcategoryId: id }, data: { subcategoryId: null } });
    }
    // The topic route (and its placements) cascade with the category.
    await tx.category.delete({ where: { id } });
  });
  return category;
}

export const categoryService = {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  reorderCategories,
  deleteCategory,
  syncTopicRoute,
};
