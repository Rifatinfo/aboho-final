import { rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const options = {
  windowMs: FIFTEEN_MINUTES,
  standardHeaders: "draft-8",
  legacyHeaders: false,
} as const;

// Staff API calls are authenticated and counted separately (cmsRateLimiter).
export const apiRateLimiter = rateLimit({
  ...options,
  limit: 500,
  // The admin portal, writer studio and chat have their own, higher limit (cmsRateLimiter).
  skip: (req) => req.path.startsWith("/cms/") || req.path.startsWith("/writer/") || req.path.startsWith("/chat/"),
  message: { success: false, message: "Too many requests, please try again later" },
});

/** The admin portal: one editing session makes hundreds of small requests. */
export const cmsRateLimiter = rateLimit({
  ...options,
  limit: 6000,
  message: { success: false, message: "Too many requests, please try again later" },
});

/** The public read API (called by the website's server for every page render). */
export const publicRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  limit: 3000,
  message: { success: false, message: "Too many requests, please try again later" },
});

/** Stricter limit for credential endpoints to slow down brute-force attempts. */
export const authRateLimiter = rateLimit({
  ...options,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { success: false, message: "Too many authentication attempts, please try again later" },
});
