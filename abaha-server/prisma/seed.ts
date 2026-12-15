// Creates (or promotes) the initial admin account and the CMS base structure
// (categories, pages, routes, sections, menus, settings, role permissions).
// Run with `npm run db:seed`. Safe to re-run: nothing that exists is changed.
// To import the old static dummy content as well, run `npm run cms:import-content`.
import { prisma } from "../src/app/config/prisma.js";
import { Role } from "../src/generated/prisma/enums.js";
import { hashPassword } from "../src/app/utils/password.js";
import { seedCmsBase } from "./cms-seed.js";

const email = process.env["SEED_ADMIN_EMAIL"]?.trim().toLowerCase();
const password = process.env["SEED_ADMIN_PASSWORD"];

if (!email || !password || password.length < 8) {
  console.error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (min 8 characters) in .env to seed an admin.");
  process.exit(1);
}

try {
  const admin = await prisma.user.upsert({
    where: { email },
    update: { role: Role.ADMIN, isActive: true },
    create: { name: "Administrator", email, password: await hashPassword(password), role: Role.ADMIN },
    select: { id: true, email: true },
  });
  console.log(`✔ Admin ready: ${admin.email} (${admin.id})`);
  await seedCmsBase();
  console.log("✔ Done");
} finally {
  await prisma.$disconnect();
}
