// `npm run cms:rename-news` (after `npm run build`): renames the /news section
// from "খবর" to "তথ্য" and the "ভিডিও সংবাদ" format to "ভিডিও তথ্য" in a
// database seeded before the rename. Only labels still set to the old default
// are changed, so anything renamed by hand in the admin portal is kept.
// Safe to run more than once. Compiled with the app, so it runs on the server.
import { prisma } from "../app/config/prisma.js";

const OLD_DESCRIPTION = "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও সংবাদ — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।";
const NEW_DESCRIPTION = "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও তথ্য — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।";

const SECTION_NAMES: [string, string][] = [
  ["খবর — lead", "তথ্য — lead"],
  ["খবর — বিশেষ", "তথ্য — বিশেষ"],
  ["খবর — grid", "তথ্য — grid"],
  ["আরও খবর grid", "আরও তথ্য grid"],
];

try {
  const news = await prisma.page.findUnique({ where: { key: "news" } });
  if (!news) {
    console.log("No /news page in this database: nothing to rename (a fresh start creates it with the new names).");
  } else {
    const counts: Record<string, number> = {};

    counts["page title"] = (await prisma.page.updateMany({ where: { id: news.id, title: "খবর" }, data: { title: "তথ্য" } })).count;
    counts["page description"] = (
      await prisma.page.updateMany({ where: { id: news.id, description: OLD_DESCRIPTION }, data: { description: NEW_DESCRIPTION } })
    ).count;

    counts["tab সব খবর"] = (
      await prisma.pageRoute.updateMany({ where: { pageId: news.id, key: "root", label: "সব খবর" }, data: { label: "সব তথ্য" } })
    ).count;
    counts["tab ভিডিও সংবাদ"] = (
      await prisma.pageRoute.updateMany({ where: { pageId: news.id, key: "video", label: "ভিডিও সংবাদ" }, data: { label: "ভিডিও তথ্য" } })
    ).count;

    // Menu links to the /news page or its video tab (header, footer, ফরম্যাট menu).
    counts["menu items"] =
      (await prisma.menuItem.updateMany({ where: { label: "খবর", OR: [{ pageId: news.id }, { url: "/news" }] }, data: { label: "তথ্য" } }))
        .count +
      (await prisma.menuItem.updateMany({ where: { label: "ভিডিও সংবাদ" }, data: { label: "ভিডিও তথ্য" } })).count;

    let sections = 0;
    for (const [from, to] of SECTION_NAMES) sections += (await prisma.pageSection.updateMany({ where: { name: from }, data: { name: to } })).count;
    counts["section names"] = sections;

    for (const [what, count] of Object.entries(counts)) console.log(`  ${count ? "✔" : "·"} ${what}: ${count} updated`);
    console.log("✔ Done. The site shows the new names within about 30 seconds.");
  }
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
