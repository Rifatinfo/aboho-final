import { cacheLife, cacheTag } from "next/cache";
import type { CmsAuthor, CmsCard, CmsContentType, CmsDetailResponse, CmsPageResponse, CmsSite } from "@/types/cms";
import { env } from "./env";

/**
 * Server-side reads from the CMS public API.
 *
 * Every call is cached under the "cms" tag: the API calls /api/revalidate after
 * any change in the admin portal, and the cache also refreshes in the
 * background every 30 seconds as a safety net.
 *
 * A failed request (API down, network error) resolves to { ok: false }: lists
 * then render empty, and detail pages call cmsUnavailable() so the error page
 * shows (the site never shows sample content). A 404 is reported as such, so
 * pages can answer "not found".
 */
export type CmsResult<T> = { ok: true; data: T } | { ok: false; status: number };

/**
 * `next build` prerenders every page at once, so the API can answer slowly
 * while it works through the queue. A build waits longer and retries more,
 * and never bakes an "unavailable" result into a page: if the API still
 * doesn't answer, the read throws, that one page fails, and Next.js retries it
 * (experimental.staticGenerationRetryCount in next.config.ts).
 */
const IS_BUILD = process.env.NEXT_PHASE === "phase-production-build";
const TIMEOUT_MS = IS_BUILD ? 30_000 : 8_000;
/** Pauses before each retry: one quick retry for visitors, a few patient ones during a build. */
const RETRY_DELAYS_MS = IS_BUILD ? [1_000, 3_000, 8_000] : [0];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function cmsGet<T>(path: string): Promise<CmsResult<T>> {
  "use cache";
  cacheTag("cms");
  let result = await request<T>(path);
  // Retries: a blip must not turn into a cached "unavailable".
  for (const delay of RETRY_DELAYS_MS) {
    if (!isTransient(result)) break;
    if (delay) await sleep(delay);
    result = await request<T>(path);
  }
  if (isTransient(result)) {
    // Thrown errors aren't cached, so the page's retry asks the API again.
    if (IS_BUILD) throw new Error(`The CMS did not answer during the build (status ${result.ok ? 200 : result.status}): ${path}`);
    cacheLife({ stale: 30, revalidate: 5, expire: 3600 });
  } else cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  return result;
}

const isTransient = (result: CmsResult<unknown>) => !result.ok && (result.status === 0 || result.status === 429 || result.status >= 500);

async function request<T>(path: string): Promise<CmsResult<T>> {
  try {
    const response = await fetch(`${env.apiUrl}/public${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const json = (await response.json()) as { success: boolean; data: T; message?: string };
    if (!response.ok) {
      // An API that doesn't have this endpoint yet is "unavailable", not "content deleted".
      const missingRoute = response.status === 404 && Boolean(json.message?.startsWith("Route "));
      return { ok: false, status: missingRoute ? 0 : response.status };
    }
    return json.success ? { ok: true, data: json.data } : { ok: false, status: response.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

/** Route params arrive percent-encoded for non-ASCII slugs. */
function decodeSlug(slug: string) {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

const qs = (params: Record<string, string | number | undefined | null>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

/** Settings, menus, categories and pages: everything the header/footer need. */
export function getSite() {
  return cmsGet<CmsSite>("/site");
}

/** One page's sections filled for a route (tab, category topic or search). */
export function getPage(key: string, params: { tab?: string; topic?: string; q?: string } = {}) {
  return cmsGet<CmsPageResponse>(`/pages/${encodeURIComponent(key)}${qs(params)}`);
}

/** The id staticParams prerenders when nothing is published yet. */
const NO_SLUG = "__none__";

/** A detail page's read failed for a reason other than "not found". */
export function cmsUnavailable(status: number): never {
  throw new Error(`The CMS could not be reached (status ${status}).`);
}

/** A content item for a detail page, plus related lists. `types` guards the route. */
export function getContent(slug: string, types: CmsContentType[]): Promise<CmsResult<CmsDetailResponse>> {
  if (slug === NO_SLUG) return Promise.resolve({ ok: false, status: 404 });
  return cmsGet<CmsDetailResponse>(`/content/${encodeURIComponent(decodeSlug(slug))}${qs({ types: types.join(",") })}`);
}

export function listContent(params: { types?: CmsContentType[]; subtype?: string; category?: string; author?: string; sort?: "latest" | "popular"; limit?: number; exclude?: string[] }) {
  return cmsGet<{ items: CmsCard[]; total: number }>(
    `/content${qs({
      types: params.types?.join(","),
      subtype: params.subtype,
      category: params.category,
      author: params.author,
      sort: params.sort,
      limit: params.limit,
      exclude: params.exclude?.join(","),
    })}`,
  );
}

/** Slugs for generateStaticParams. */
export function listSlugs(types: CmsContentType[]) {
  return cmsGet<{ slug: string; type: CmsContentType }[]>(`/slugs${qs({ types: types.join(",") })}`);
}

export function getAuthors() {
  return cmsGet<CmsAuthor[]>("/authors");
}

export function getAuthorPage(slug: string) {
  return cmsGet<{ author: CmsAuthor; writings: CmsCard[]; talks: CmsCard[] }>(`/authors/${encodeURIComponent(decodeSlug(slug))}`);
}

/** Previews are per-request and never cached. */
export async function getPreview(token: string): Promise<CmsResult<CmsDetailResponse["item"]>> {
  try {
    const response = await fetch(`${env.apiUrl}/public/preview/${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!response.ok) return { ok: false, status: response.status };
    const json = (await response.json()) as { success: boolean; data: CmsDetailResponse["item"] };
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, status: 0 };
  }
}

/**
 * Slugs to prerender, from the CMS. With cacheComponents the list can't be
 * empty, so when there is nothing published yet a placeholder id is returned;
 * it renders as a 404 and real slugs render on demand.
 */
export async function staticParams(types: CmsContentType[]): Promise<{ id: string }[]> {
  // If the list can't be read, prerender nothing for this route: its pages are
  // then rendered (and cached) on their first visit instead of failing the build.
  const result = await listSlugs(types).catch(() => null);
  const slugs = result?.ok ? result.data.map((s) => s.slug) : [];
  return (slugs.length ? slugs.slice(0, 200) : [NO_SLUG]).map((id) => ({ id }));
}
