import { Router, type Request, type Response } from "express";
import { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import { MenuItemType } from "../../../generated/prisma/enums.js";
import { prisma } from "../../config/prisma.js";
import { HttpStatus } from "../../constants/http-status.js";
import { AppError } from "../../errors/app-error.js";
import { requirePermission } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { logActivity } from "../../utils/activity-log.js";
import { notifyFrontend } from "../../utils/revalidate.js";
import { sendResponse } from "../../utils/send-response.js";
import { topicPath } from "../category/category.service.js";

const MAX_DEPTH = 3;

// ─── Validation ──────────────────────────────────────────────────────────────

const idParams = z.object({ id: z.uuid() });
const itemParams = z.object({ itemId: z.uuid() });

const itemFields = {
  label: z.string().trim().min(1, "Label is required").max(160),
  type: z.enum(MenuItemType).default(MenuItemType.CUSTOM),
  url: z
    .string()
    .trim()
    .max(1000)
    .regex(/^(https?:\/\/|\/|#|mailto:|tel:)/, "Use a full URL, a path starting with /, # or mailto:")
    .nullable()
    .optional(),
  icon: z.string().trim().max(60).nullable().optional(),
  pageId: z.uuid().nullable().optional(),
  routeId: z.uuid().nullable().optional(),
  categoryId: z.uuid().nullable().optional(),
  parentId: z.uuid().nullable().optional(),
  openInNewTab: z.boolean().default(false),
  isVisible: z.boolean().default(true),
};

const createItemBody = z.object(itemFields);
const updateItemBody = z.object({
  ...itemFields,
  label: itemFields.label.optional(),
  type: z.enum(MenuItemType).optional(),
  openInNewTab: z.boolean().optional(),
  isVisible: z.boolean().optional(),
});
const updateMenuBody = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
});
const treeBody = z.object({
  items: z
    .array(z.object({ id: z.uuid(), parentId: z.uuid().nullable(), order: z.number().int().min(0).max(10_000) }))
    .max(500),
});

type CreateItemBody = z.infer<typeof createItemBody>;
type UpdateItemBody = z.infer<typeof updateItemBody>;

// ─── Service ─────────────────────────────────────────────────────────────────

const itemInclude = {
  page: { select: { id: true, title: true, path: true, isVisible: true } },
  route: { select: { id: true, label: true, path: true, isActive: true } },
  category: { select: { id: true, name: true, slug: true, isActive: true } },
} satisfies Prisma.MenuItemInclude;

type ItemRecord = Prisma.MenuItemGetPayload<{ include: typeof itemInclude }>;

export function resolveMenuUrl(item: ItemRecord): string | null {
  switch (item.type) {
    case MenuItemType.PAGE:
      return item.page?.path ?? null;
    case MenuItemType.ROUTE:
      return item.route?.path ?? null;
    case MenuItemType.CATEGORY:
      return item.category ? topicPath(item.category.slug) : null;
    default:
      return item.url;
  }
}

/** A target that is hidden/disabled hides the link on the public site too. */
export function isTargetLive(item: ItemRecord): boolean {
  if (item.type === MenuItemType.PAGE) return item.page?.isVisible ?? false;
  if (item.type === MenuItemType.ROUTE) return item.route?.isActive ?? false;
  if (item.type === MenuItemType.CATEGORY) return item.category?.isActive ?? false;
  return true;
}

export interface MenuNode {
  id: string;
  label: string;
  type: MenuItemType;
  url: string | null;
  icon: string | null;
  openInNewTab: boolean;
  isVisible: boolean;
  targetLive: boolean;
  order: number;
  parentId: string | null;
  pageId: string | null;
  routeId: string | null;
  categoryId: string | null;
  targetLabel: string | null;
  children: MenuNode[];
}

export function buildMenuTree(items: ItemRecord[]): MenuNode[] {
  const nodes = new Map<string, MenuNode>();
  for (const item of items) {
    nodes.set(item.id, {
      id: item.id,
      label: item.label,
      type: item.type,
      url: resolveMenuUrl(item),
      icon: item.icon,
      openInNewTab: item.openInNewTab,
      isVisible: item.isVisible,
      targetLive: isTargetLive(item),
      order: item.order,
      parentId: item.parentId,
      pageId: item.pageId,
      routeId: item.routeId,
      categoryId: item.categoryId,
      targetLabel: item.page?.title ?? item.route?.label ?? item.category?.name ?? null,
      children: [],
    });
  }
  const roots: MenuNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    (parent ? parent.children : roots).push(node);
  }
  const sort = (list: MenuNode[]) => {
    list.sort((a, b) => a.order - b.order);
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

async function getMenu(id: string) {
  const menu = await prisma.menu.findUnique({ where: { id }, include: { items: { include: itemInclude } } });
  if (!menu) throw AppError.notFound("Menu not found");
  const { items, ...rest } = menu;
  return { ...rest, itemCount: items.length, items: buildMenuTree(items) };
}

async function depthOf(parentId: string | null | undefined): Promise<number> {
  let depth = 0;
  let cursor = parentId ?? null;
  while (cursor) {
    depth += 1;
    const parent: { parentId: string | null } | null = await prisma.menuItem.findUnique({
      where: { id: cursor },
      select: { parentId: true },
    });
    cursor = parent?.parentId ?? null;
  }
  return depth;
}

async function assertTarget(body: Partial<CreateItemBody>, type: MenuItemType) {
  if (type === MenuItemType.CUSTOM && !body.url) throw AppError.badRequest("A custom link needs a URL");
  if (type === MenuItemType.PAGE && !(body.pageId && (await prisma.page.findUnique({ where: { id: body.pageId } })))) {
    throw AppError.badRequest("Choose the page this link points to");
  }
  if (type === MenuItemType.ROUTE && !(body.routeId && (await prisma.pageRoute.findUnique({ where: { id: body.routeId } })))) {
    throw AppError.badRequest("Choose the route this link points to");
  }
  if (type === MenuItemType.CATEGORY && !(body.categoryId && (await prisma.category.findUnique({ where: { id: body.categoryId } })))) {
    throw AppError.badRequest("Choose the category this link points to");
  }
}

const targetData = (type: MenuItemType, body: Partial<CreateItemBody>) => ({
  type,
  url: type === MenuItemType.CUSTOM ? (body.url ?? null) : null,
  pageId: type === MenuItemType.PAGE ? (body.pageId ?? null) : null,
  routeId: type === MenuItemType.ROUTE ? (body.routeId ?? null) : null,
  categoryId: type === MenuItemType.CATEGORY ? (body.categoryId ?? null) : null,
});

// ─── Routes ──────────────────────────────────────────────────────────────────

/** Mounted at /cms/menus. */
export const MenuRoutes = Router();
MenuRoutes.use(requirePermission("menus.manage"));

MenuRoutes.get(
  "/",
  catchAsync(async (_req: Request, res: Response) => {
    const menus = await prisma.menu.findMany({ orderBy: { createdAt: "asc" }, select: { id: true } });
    sendResponse(res, { message: "Menus retrieved", data: await Promise.all(menus.map((m) => getMenu(m.id))) });
  }),
);

MenuRoutes.get(
  "/:id",
  validateRequest({ params: idParams }),
  catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    sendResponse(res, { message: "Menu retrieved", data: await getMenu(req.params.id) });
  }),
);

MenuRoutes.patch(
  "/:id",
  validateRequest({ params: idParams, body: updateMenuBody }),
  catchAsync(async (req: Request<{ id: string }, unknown, z.infer<typeof updateMenuBody>>, res: Response) => {
    const menu = await prisma.menu.update({ where: { id: req.params.id }, data: req.body });
    await logActivity(req, { action: "update", entityType: "menu", entityId: menu.id, entityLabel: menu.name });
    sendResponse(res, { message: "Menu updated", data: await getMenu(menu.id) });
  }),
);

MenuRoutes.post(
  "/:id/items",
  validateRequest({ params: idParams, body: createItemBody }),
  catchAsync(async (req: Request<{ id: string }, unknown, CreateItemBody>, res: Response) => {
    const menu = await prisma.menu.findUnique({ where: { id: req.params.id } });
    if (!menu) throw AppError.notFound("Menu not found");
    await assertTarget(req.body, req.body.type);
    if (req.body.parentId) {
      const parent = await prisma.menuItem.findUnique({ where: { id: req.body.parentId } });
      if (!parent || parent.menuId !== menu.id) throw AppError.badRequest("The parent item is not in this menu");
      if ((await depthOf(req.body.parentId)) + 1 >= MAX_DEPTH) throw AppError.badRequest(`Menus can nest at most ${MAX_DEPTH} levels`);
    }
    const order =
      ((await prisma.menuItem.aggregate({ where: { menuId: menu.id, parentId: req.body.parentId ?? null }, _max: { order: true } }))._max
        .order ?? -1) + 1;
    const item = await prisma.menuItem.create({
      data: {
        menuId: menu.id,
        parentId: req.body.parentId ?? null,
        label: req.body.label,
        icon: req.body.icon ?? null,
        openInNewTab: req.body.openInNewTab,
        isVisible: req.body.isVisible,
        order,
        ...targetData(req.body.type, req.body),
      },
    });
    await logActivity(req, { action: "create", entityType: "menu-item", entityId: item.id, entityLabel: `${menu.name} › ${item.label}` });
    notifyFrontend();
    sendResponse(res, { statusCode: HttpStatus.CREATED, message: "Menu item added", data: await getMenu(menu.id) });
  }),
);

MenuRoutes.patch(
  "/items/:itemId",
  validateRequest({ params: itemParams, body: updateItemBody }),
  catchAsync(async (req: Request<{ itemId: string }, unknown, UpdateItemBody>, res: Response) => {
    const current = await prisma.menuItem.findUnique({ where: { id: req.params.itemId }, include: { menu: true } });
    if (!current) throw AppError.notFound("Menu item not found");
    const type = req.body.type ?? current.type;
    const merged = {
      url: req.body.url !== undefined ? req.body.url : current.url,
      pageId: req.body.pageId !== undefined ? req.body.pageId : current.pageId,
      routeId: req.body.routeId !== undefined ? req.body.routeId : current.routeId,
      categoryId: req.body.categoryId !== undefined ? req.body.categoryId : current.categoryId,
    };
    await assertTarget(merged, type);
    const item = await prisma.menuItem.update({
      where: { id: current.id },
      data: {
        ...(req.body.label !== undefined && { label: req.body.label }),
        ...(req.body.icon !== undefined && { icon: req.body.icon }),
        ...(req.body.openInNewTab !== undefined && { openInNewTab: req.body.openInNewTab }),
        ...(req.body.isVisible !== undefined && { isVisible: req.body.isVisible }),
        ...targetData(type, merged),
      },
    });
    await logActivity(req, { action: "update", entityType: "menu-item", entityId: item.id, entityLabel: `${current.menu.name} › ${item.label}` });
    notifyFrontend();
    sendResponse(res, { message: "Menu item updated", data: await getMenu(current.menuId) });
  }),
);

MenuRoutes.delete(
  "/items/:itemId",
  validateRequest({ params: itemParams }),
  catchAsync(async (req: Request<{ itemId: string }>, res: Response) => {
    const item = await prisma.menuItem.findUnique({ where: { id: req.params.itemId }, include: { menu: true } });
    if (!item) throw AppError.notFound("Menu item not found");
    await prisma.menuItem.delete({ where: { id: item.id } });
    await logActivity(req, { action: "delete", entityType: "menu-item", entityId: item.id, entityLabel: `${item.menu.name} › ${item.label}` });
    notifyFrontend();
    sendResponse(res, { message: "Menu item removed", data: await getMenu(item.menuId) });
  }),
);

/** Saves the whole order/nesting at once (drag & drop in the admin). */
MenuRoutes.put(
  "/:id/tree",
  validateRequest({ params: idParams, body: treeBody }),
  catchAsync(async (req: Request<{ id: string }, unknown, z.infer<typeof treeBody>>, res: Response) => {
    const menu = await prisma.menu.findUnique({ where: { id: req.params.id }, include: { items: { select: { id: true, parentId: true, order: true } } } });
    if (!menu) throw AppError.notFound("Menu not found");
    const ids = new Set(menu.items.map((i) => i.id));
    const parents = new Map(req.body.items.map((i) => [i.id, i.parentId]));
    for (const item of req.body.items) {
      if (!ids.has(item.id) || (item.parentId && !ids.has(item.parentId))) throw AppError.badRequest("Items must belong to this menu");
      let depth = 0;
      let cursor = item.parentId;
      const visited = new Set<string>([item.id]);
      while (cursor) {
        if (visited.has(cursor)) throw AppError.badRequest("A menu item cannot be nested inside itself");
        visited.add(cursor);
        depth += 1;
        cursor = parents.get(cursor) ?? null;
      }
      if (depth >= MAX_DEPTH) throw AppError.badRequest(`Menus can nest at most ${MAX_DEPTH} levels`);
    }
    const moved = req.body.items.filter((item) => {
      const current = menu.items.find((i) => i.id === item.id);
      return current?.order !== item.order || current.parentId !== item.parentId;
    });
    await prisma.$transaction(
      moved.map((item) => prisma.menuItem.update({ where: { id: item.id }, data: { parentId: item.parentId, order: item.order } })),
    );
    await logActivity(req, { action: "reorder", entityType: "menu", entityId: menu.id, entityLabel: menu.name });
    notifyFrontend();
    sendResponse(res, { message: "Menu order saved", data: await getMenu(menu.id) });
  }),
);

export { itemInclude as menuItemInclude };
