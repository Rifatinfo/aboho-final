// `npm run cms:seed-base` (after `npm run build`): creates whatever is missing
// of the CMS base structure (pages, routes, sections, categories, menus,
// settings, role permissions). Nothing that exists is changed, so it is safe
// to re-run, e.g. to restore a page or menu deleted by mistake.
// Compiled with the app, so it runs on the server without dev dependencies.
import { prisma } from "../app/config/prisma.js";
import { seedCmsBase } from "../app/bootstrap/cms-base.js";

try {
  await seedCmsBase();
  console.log("✔ CMS base structure ready");
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
