export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  DASHBOARD: "/dashboard",
  DASHBOARD_IMAGES: "/dashboard/images",
  NEWS: "/news",
  VIDEO: "/video",
  PHOTO: "/photo",
  OPINION: "/opinion",
  FACT_CHECK: "/fact-check",
  SPECIAL: "/special",
  ABOUT: "/about",
  EDITORIAL_POLICY: "/editorial-policy",
  CONTACT: "/contact",
  TEAM: "/team",
  SUBMIT: "/submit",
  ADVERTISE: "/advertise",
  CAREERS: "/careers",
  PRIVACY: "/privacy",
  TERMS: "/terms",
} as const;

/** Detail-page links for every content type. Use these instead of hand-built strings. */
export const href = {
  news: (id: string) => `${ROUTES.NEWS}/${id}`,
  video: (id: string) => `${ROUTES.VIDEO}/${id}`,
  photo: (id: string) => `${ROUTES.PHOTO}/${id}`,
  opinion: (id: string) => `${ROUTES.OPINION}/${id}`,
  opinionVideo: (id: string) => `${ROUTES.OPINION}/video/${id}`,
  author: (id: string) => `${ROUTES.OPINION}/author/${id}`,
  factCheck: (id: string) => `${ROUTES.FACT_CHECK}/${id}`,
  chapter: (id: string) => `${ROUTES.SPECIAL}/${id}`,
};

/** A listing URL with one tab query param; the default tab ("all") keeps the bare path. */
export function tabHref(basePath: string, param: string, id: string): string {
  return id === "all" ? basePath : `${basePath}?${param}=${encodeURIComponent(id)}`;
}

/** Must match the non-secret flag cookie set by the API (abaha-server auth.constants.ts). */
export const SESSION_FLAG_COOKIE = "abaha_session";
