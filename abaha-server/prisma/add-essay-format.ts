// One-off update for a database seeded before the প্রবন্ধ (essay) article format
// existed. The seed only creates routes and menus that are missing entirely, so
// on an existing database it would not add the new /news tab to the header's
// ফরম্যাট menu. This adds both, and is safe to run more than once.
//
// Run with `npm run cms:add-essay-format`.

import { prisma } from "../src/app/config/prisma.js";
import { MenuItemType, RouteKind } from "../src/generated/prisma/enums.js";
import { asJson } from "../src/app/utils/json.js";

const KEY = "essay";
const LABEL = "প্রবন্ধ";
const PATH = `/news?tab=${KEY}`;

async function main() {
  const page = await prisma.page.findUnique({ where: { key: "news" }, select: { id: true } });
  if (!page) throw new Error('The "news" page is missing: run the seed first.');

  // 1. The /news?tab=essay route, placed right after the other format tabs (after ভিডিও সংবাদ).
  let route = await prisma.pageRoute.findUnique({ where: { pageId_key: { pageId: page.id, key: KEY } } });
  if (route) {
    console.log(`  · Route ${PATH} already exists`);
  } else {
    const video = await prisma.pageRoute.findUnique({ where: { pageId_key: { pageId: page.id, key: "video" } } });
    const order = (video?.order ?? 3) + 1;
    route = await prisma.$transaction(async (tx) => {
      // Make room: the region tabs that come after the formats move down one place.
      await tx.pageRoute.updateMany({ where: { pageId: page.id, order: { gte: order } }, data: { order: { increment: 1 } } });
      return tx.pageRoute.create({
        data: {
          pageId: page.id,
          key: KEY,
          label: LABEL,
          kind: RouteKind.TAB,
          path: PATH,
          query: asJson({ tab: KEY }),
          filter: asJson({ subtype: KEY }),
          order,
        },
      });
    });
    console.log(`  ✔ Route ${PATH} created`);
  }

  // 2. The menu item under তথ্য in the header's ফরম্যাট menu, after the existing ones.
  const menu = await prisma.menu.findUnique({ where: { key: "header-formats" }, select: { id: true } });
  if (!menu) {
    console.log('  · No "header-formats" menu: the site uses its built-in list (already includes প্রবন্ধ)');
    return;
  }
  const parent = await prisma.menuItem.findFirst({ where: { menuId: menu.id, parentId: null, label: "তথ্য" } });
  if (!parent) {
    console.log('  · No "তথ্য" item in the ফরম্যাট menu: add প্রবন্ধ in the admin (Menus) where you want it');
    return;
  }
  const children = await prisma.menuItem.findMany({ where: { parentId: parent.id }, select: { label: true, routeId: true, order: true } });
  if (children.some((c) => c.label === LABEL || c.routeId === route.id)) {
    console.log(`  · Menu item ${LABEL} already exists under তথ্য`);
    return;
  }
  await prisma.menuItem.create({
    data: {
      menuId: menu.id,
      parentId: parent.id,
      label: LABEL,
      order: Math.max(-1, ...children.map((c) => c.order)) + 1,
      type: MenuItemType.ROUTE,
      routeId: route.id,
    },
  });
  console.log(`  ✔ Menu item ${LABEL} added under তথ্য`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
