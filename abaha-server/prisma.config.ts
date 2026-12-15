/// <reference types="node" />
// ^ This file sits outside tsconfig.json's rootDir ("src"), so the editor's
// language service checks it without that config and its "types": ["node"].
// The reference above resolves `process` for this file only.
import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma ORM 7 configuration, used by the Prisma CLI (generate, migrate, studio).
// At runtime the client receives its connection through the pg driver adapter
// in src/app/config/prisma.ts instead.
export default defineConfig({
  // Folder-based (multi-file) schema. `schema.prisma` with the generator and
  // datasource must sit at the root of this folder.
  schema: "prisma/schema",
  migrations: {
    // Prisma requires the migrations folder next to schema.prisma.
    path: "prisma/schema/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Read directly from process.env (not src/app/config/env.ts): that module
    // validates the full env, including secrets Prisma CLI commands don't need,
    // and `prisma generate` must still succeed with only DATABASE_URL set.
    url: process.env["DATABASE_URL"] ?? "",
  },
});
