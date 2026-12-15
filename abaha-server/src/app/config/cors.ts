import type { CorsOptions } from "cors";
import { envVars } from "./env.js";

/**
 * Origins are compared exactly, so a trailing slash or a stray space in an env
 * var is the difference between a working client and a browser-side CORS
 * error that never reaches a log. Normalizing here means the deployment can
 * be sloppy without breaking the app.
 */
const normalize = (value: string): string => value.trim().replace(/\/+$/, "");

// envVars.CLIENT_URL is already a validated, comma-split list of URLs (see
// src/app/config/env.ts); this just dedupes and re-normalizes defensively.
export const allowedOrigins: string[] = Array.from(new Set(envVars.CLIENT_URL.map(normalize)));

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // Same-origin requests (curl, server-to-server calls, mobile apps) send no Origin header.
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(normalize(origin))) return callback(null, true);

    console.warn(`[cors] blocked origin ${origin}. Allowed: ${allowedOrigins.join(", ") || "(none configured)"}`);
    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
  maxAge: 86400,
};
