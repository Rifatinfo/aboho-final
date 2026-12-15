import { envVars } from "../config/env.js";
import { logger } from "../config/logger.js";

let pending: ReturnType<typeof setTimeout> | null = null;

/**
 * Tells the public site (abaha-client) to drop its cached CMS data so a change
 * made in the admin portal shows up on the next page view. Calls are debounced
 * (a bulk edit triggers one request) and failures are only logged: the site
 * also refreshes on its own within its short cache lifetime.
 */
export function notifyFrontend(): void {
  const { FRONTEND_REVALIDATE_URL: url, REVALIDATE_SECRET: secret } = envVars;
  if (!url || !secret) return;
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tag: "cms" }),
      signal: AbortSignal.timeout(5000),
    })
      .then((response) => {
        if (!response.ok) logger.warn({ status: response.status }, "Frontend revalidation was rejected");
      })
      .catch((error: unknown) => logger.warn({ err: error }, "Frontend revalidation failed"));
  }, 300);
  pending.unref?.();
}
