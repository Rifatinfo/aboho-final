// `npm run cms:update-contact` (after `npm run build`): replaces the old
// Telegram link (t.me/abahunews) and email (info@abaha.net) on demand. The
// server also does this by itself on startup (src/app/bootstrap/data-fixes.ts).
// Only those exact old values are replaced.
import { prisma } from "../app/config/prisma.js";
import { updateContactSettings } from "../app/bootstrap/data-fixes.js";

try {
  for (const line of await updateContactSettings()) console.log(`  ${line}`);
  console.log("✔ Done. The site shows the new values within about 30 seconds.");
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
