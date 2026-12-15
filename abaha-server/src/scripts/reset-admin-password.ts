// `npm run admin:reset-password` (after `npm run build`): sets the admin
// account from SEED_ADMIN_EMAIL to the password in SEED_ADMIN_PASSWORD.
// Compiled with the app, so it runs on the server without dev dependencies.
import { prisma } from "../app/config/prisma.js";
import { resetAdminPassword } from "../app/bootstrap/admin-account.js";

try {
  const { email, created } = await resetAdminPassword();
  console.log(created ? `✔ Admin account created: ${email}` : `✔ Password reset for ${email} (other sessions signed out)`);
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
