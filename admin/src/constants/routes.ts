/** Every admin portal route lives under /admin. */
export const ROUTES = {
  HOME: "/admin/dashboard",
  /** Writers' workspace home. */
  WRITER_HOME: "/writer/dashboard",
  LOGIN: "/admin/login",
  FORGOT_PASSWORD: "/admin/forgot-password",
  RESET_PASSWORD: "/admin/reset-password",
} as const;

/** Pages reachable without a session. */
export const PUBLIC_ADMIN_PATHS: string[] = [ROUTES.LOGIN, ROUTES.FORGOT_PASSWORD, ROUTES.RESET_PASSWORD];

/** Must match the non-secret flag cookie set by the API (abaha-server auth.constants.ts). */
export const SESSION_FLAG_COOKIE = "abaha_session";
