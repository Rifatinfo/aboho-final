import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import type { Request, Response } from "express";
import helmet from "helmet";
import { allowedOrigins, corsOptions } from "./app/config/cors.js";
import { envVars } from "./app/config/env.js";
import { CDN_ROOT } from "./app/config/paths.js";
import { UPLOADS_ROUTE } from "./app/constants/upload.constants.js";
import { errorHandler, notFoundHandler } from "./app/middlewares/error-handler.js";
import { apiRateLimiter, publicRateLimiter } from "./app/middlewares/rate-limit.js";
import { requestLogger } from "./app/middlewares/request-logger.js";
import { PublicRoutes } from "./app/modules/public/public.routes.js";
import { router } from "./app/routes/index.js";
import { sendResponse } from "./app/utils/send-response.js";

export const app = express();

if (envVars.TRUST_PROXY) app.set("trust proxy", 1);

app.use(requestLogger);
app.use(helmet());
app.use(cors(corsOptions));
// Long-form content (article bodies) needs more room than the default; only
// the authenticated CMS API and writer studio get the larger limit. body-parser skips a body
// that was already parsed, so this must come before the general parser.
app.use("/api/v1/cms", express.json({ limit: "2mb" }));
app.use("/api/v1/writer", express.json({ limit: "2mb" }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());


app.use(
  UPLOADS_ROUTE,
  helmet.crossOriginResourcePolicy({ policy: "cross-origin" }),
  express.static(CDN_ROOT, {
    index: false,
    dotfiles: "deny",
    redirect: false,
    immutable: true,
    maxAge: "365d",
  }),
);


app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, {
    message: "ABaha Server is running",
    data: { status: "healthy", uptime: Math.round(process.uptime()), allowedOrigins },
  });
});

// The public site's server renders every page from this API, so it gets its
// own, much higher limit instead of sharing the per-visitor API limit.
app.use("/api/v1/public", publicRateLimiter, PublicRoutes);
app.use("/api/v1", apiRateLimiter, router);

app.use(notFoundHandler);
app.use(errorHandler);
