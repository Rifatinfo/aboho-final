// `npm run cms:rename-news` (after `npm run build`): renames খবর → তথ্য and
// ভিডিও সংবাদ → ভিডিও তথ্য on demand. The server also does this by itself on
// startup (src/app/bootstrap/data-fixes.ts). Only old default labels change.
import { prisma } from "../app/config/prisma.js";
import { renameNewsLabels } from "../app/bootstrap/data-fixes.js";

try {
  for (const line of await renameNewsLabels()) console.log(`  ${line}`);
  console.log("✔ Done. The site shows the new names within about 30 seconds.");
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
