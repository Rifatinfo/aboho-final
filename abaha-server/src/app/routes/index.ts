import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { HttpStatus } from "../constants/http-status.js";
import { authenticate, requireStaff } from "../middlewares/auth.js";
import { catchAsync } from "../middlewares/catchAsync.js";
import { cmsRateLimiter } from "../middlewares/rate-limit.js";
import { AuthRoutes } from "../modules/auth/auth.routes.js";
import { AuthorRoutes } from "../modules/author/author.module.js";
import { CategoryRoutes } from "../modules/category/category.routes.js";
import { ChatRoutes } from "../modules/chat/chat.routes.js";
import { ContentRoutes } from "../modules/content/content.routes.js";
import { DashboardRoutes } from "../modules/dashboard/dashboard.module.js";
import { InboxRoutes, ReviewRoutes, WritersRoutes } from "../modules/editorial/review.routes.js";
import { WriterRoutes } from "../modules/editorial/writer.routes.js";
import { ImageRoutes } from "../modules/image/image.routes.js";
import { MediaRoutes } from "../modules/media/media.routes.js";
import { MenuRoutes } from "../modules/menu/menu.module.js";
import { SeoRoutes, SettingsRoutes } from "../modules/settings/settings.module.js";
import { RoleRoutes, StaffRoutes } from "../modules/staff/staff.module.js";
import { StructureRoutes } from "../modules/structure/structure.routes.js";
import { UserRoutes } from "../modules/user/user.routes.js";
import { sendResponse } from "../utils/send-response.js";

/** Mounted at /api/v1 in app.ts. */
export const router = Router();

router.get(
  "/health",
  catchAsync(async (_req, res) => {
    let database: "up" | "down" = "up";
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "down";
    }
    sendResponse(res, {
      statusCode: database === "up" ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE,
      message: database === "up" ? "OK" : "Database unavailable",
      data: { status: database === "up" ? "ok" : "degraded", database, uptime: Math.round(process.uptime()) },
    });
  }),
);

// ─── Admin portal API: every /cms route requires a signed-in staff member ────
// (admin, editor or content manager). Each route then checks its permission.
const cms = Router();
cms.use(cmsRateLimiter, authenticate, requireStaff);
cms.use("/", DashboardRoutes); // /me, /dashboard, /activity-logs, /notifications, /search
cms.use("/", StructureRoutes); // /structure, /pages, /routes, /sections
cms.use("/categories", CategoryRoutes);
cms.use("/content", ContentRoutes);
cms.use("/media", MediaRoutes);
cms.use("/authors", AuthorRoutes);
cms.use("/menus", MenuRoutes);
cms.use("/settings", SettingsRoutes);
cms.use("/seo", SeoRoutes);
cms.use("/users", StaffRoutes);
cms.use("/roles", RoleRoutes);
cms.use("/reviews", ReviewRoutes); // editorial review of writers' submissions
cms.use("/writers", WritersRoutes); // writer accounts an editor manages
cms.use("/inbox", InboxRoutes); // personal notifications (submissions, replies)

// Register new modules here.
const moduleRouters = [
  {
    path: "/auth",
    route: AuthRoutes,
  },
  {
    path: "/users",
    route: UserRoutes,
  },
  {
    path: "/images",
    route: ImageRoutes,
  },
  {
    path: "/cms",
    route: cms,
  },
  {
    // Writer workspace: WRITER accounts only, each sees only their own work.
    path: "/writer",
    route: WriterRoutes,
  },
  {
    // Writer ↔ editor chat (live over Server-Sent Events).
    path: "/chat",
    route: ChatRoutes,
  },
];

moduleRouters.forEach((route) => {
  router.use(route.path, route.route);
});
