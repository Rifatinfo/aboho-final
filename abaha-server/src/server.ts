import type { Server } from "node:http";
import { ensureAdminAccount } from "./app/bootstrap/admin-account.js";
import { ensureCmsBase } from "./app/bootstrap/cms-base.js";
import { applyDataFixes } from "./app/bootstrap/data-fixes.js";
import { app } from "./app.js";
import { configWarnings, envVars } from "./app/config/env.js";
import { logger } from "./app/config/logger.js";
import { CDN_ROOT } from "./app/config/paths.js";
import { prisma } from "./app/config/prisma.js";
import { closeAll as closeChatStreams } from "./app/modules/chat/chat.hub.js";
import { startContentScheduler, stopContentScheduler } from "./app/modules/content/content.service.js";
import { ensureCdnDirectories } from "./app/utils/image-storage.js";

let server: Server | undefined;

async function shutdown(signal: string, exitCode = 0) {
  logger.info({ signal }, "Shutting down");
  const forceExit = setTimeout(() => process.exit(1), 10_000).unref();

  stopContentScheduler();
  // Open chat streams would otherwise keep the server from closing.
  closeChatStreams();
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  await prisma.$disconnect();
  clearTimeout(forceExit);
  process.exit(exitCode);
}

export async function startServer() {
  for (const warning of configWarnings()) logger.warn(warning);

  await prisma.$connect();
  logger.info("Database connected");

  // A fresh deployment gets its first admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
  await ensureAdminAccount();

  // A fresh database gets the site's pages, sections and menus, so published content shows up.
  await ensureCmsBase();

  // One-time corrections to values saved by older versions (renamed labels, old links).
  await applyDataFixes();

  await ensureCdnDirectories();
  logger.info({ cdnRoot: CDN_ROOT }, "Image storage ready");

  server = app.listen(envVars.PORT, (error?: Error) => {
    // E.g. the port is taken: exit instead of lingering as a second copy that
    // serves nobody but still runs the scheduler.
    if (error) {
      logger.fatal({ err: error }, "Could not start listening");
      process.exit(1);
    }
    logger.info(`ABaha API listening on ${envVars.BACKEND_URL} (${envVars.NODE_ENV})`);
  });

  // Publishes scheduled content when its time comes.
  startContentScheduler();

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Unhandled promise rejection");
    void shutdown("unhandledRejection", 1);
  });
  process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "Uncaught exception");
    void shutdown("uncaughtException", 1);
  });
}
