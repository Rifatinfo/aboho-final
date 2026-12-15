import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { envVars, isProduction } from "./env.js";

// Prisma ORM 7 connects through a driver adapter; the adapter owns the pg pool.
// Opening a connection to a remote database takes over a second, so idle ones
// are kept for five minutes (pg's default is ten seconds).
const adapter = new PrismaPg({
  connectionString: envVars.DATABASE_URL,
  idleTimeoutMillis: 5 * 60 * 1000,
  keepAlive: true,
});

export const prisma = new PrismaClient({
  adapter,
  // The default limit of five seconds is only about 20 queries on a remote database.
  transactionOptions: { maxWait: 10_000, timeout: 30_000 },
  log: isProduction ? ["error"] : ["warn", "error"],
});
