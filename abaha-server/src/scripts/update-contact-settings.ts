// `npm run cms:update-contact` (after `npm run build`): replaces the old
// Telegram link (t.me/abahunews) and contact email (info@abaha.net) saved in the
// site settings with the current ones. Only those exact old values are
// replaced, so anything else set in Admin → Settings is kept. Safe to re-run.
import { prisma } from "../app/config/prisma.js";
import { asJson } from "../app/utils/json.js";

const REPLACEMENTS: { key: string; field: string; from: string; to: string }[] = [
  { key: "site", field: "telegramUrl", from: "https://t.me/abahunews", to: "https://t.me/abohonews" },
  { key: "contact", field: "email", from: "info@abaha.net", to: "info@aboho.net" },
];

try {
  for (const { key, field, from, to } of REPLACEMENTS) {
    const setting = await prisma.setting.findUnique({ where: { key } });
    const value = setting?.value;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      console.log(`  · ${key}.${field}: no saved setting (the default ${to} is used)`);
      continue;
    }
    const current = (value as Record<string, unknown>)[field];
    if (current !== from) {
      console.log(`  · ${key}.${field}: left as ${JSON.stringify(current)}`);
      continue;
    }
    await prisma.setting.update({ where: { key }, data: { value: asJson({ ...value, [field]: to }) } });
    console.log(`  ✔ ${key}.${field}: ${from} → ${to}`);
  }
  console.log("✔ Done. The site shows the new values within about 30 seconds.");
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
