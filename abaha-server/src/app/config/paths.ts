import path from "node:path";

/** abaha-server/ (this file lives in src/app/config or dist/app/config). */
export const SERVER_ROOT = path.resolve(import.meta.dirname, "..", "..", "..");

/**
 * The single source of truth for uploaded images: the `cdn-all-images/` folder
 * at the project root, next to abaha-client/ and abaha-server/. Deliberately not
 * configurable, so no second upload directory can appear.
 */
export const CDN_ROOT = path.resolve(SERVER_ROOT, "..", "cdn-all-images");
