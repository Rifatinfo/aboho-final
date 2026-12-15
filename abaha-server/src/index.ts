import { logger } from "./app/config/logger.js";
import { startServer } from "./server.js";

try {
  await startServer();
} catch (error) {
  logger.fatal({ err: error }, "Failed to start server");
  process.exit(1);
}
