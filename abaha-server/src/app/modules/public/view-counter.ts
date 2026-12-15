import { createHash } from "node:crypto";

/**
 * Decides whether a page view should be counted, the way analytics tools do:
 *   - one view per visitor per item per {@link VIEW_WINDOW_MS} (reloads,
 *     back/forward and re-renders don't add up);
 *   - crawlers, link-preview fetchers, headless browsers and prefetches are
 *     never counted;
 *   - one network address can add at most {@link MAX_PER_ADDRESS} views to an
 *     item per window, so a script inventing visitor ids can't inflate it,
 *     while an office or campus behind one address still counts normally.
 *
 * State is in memory: it resets when the server restarts (at worst a visitor
 * who reloads right after a restart is counted again) and is per process.
 */
export const VIEW_WINDOW_MS = 30 * 60_000;
export const MAX_PER_ADDRESS = 30;
const MAX_ENTRIES = 200_000;

const BOT_RE =
  /(?<!cu)bot|crawl|spider|slurp|scrap|fetch|preview|headless|phantom|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|facebookexternalhit|facebookcatalog|embedly|vkshare|w3c_validator|curl|wget|python|java\/|go-http|okhttp|axios|node-fetch|undici|libwww|httpclient|postman|insomnia/i;

/** Browser user agents all start with "Mozilla/"; empty or other ones are tools. */
export function isBotAgent(userAgent: string | undefined): boolean {
  if (!userAgent || !userAgent.startsWith("Mozilla/")) return true;
  return BOT_RE.test(userAgent);
}

export interface ViewRequest {
  contentId: string;
  visitorId?: string;
  ip: string;
  userAgent?: string;
  /** Sec-Purpose / Purpose / X-Purpose / X-Moz header, when the browser sent one. */
  purpose?: string;
}

const hash = (s: string) => createHash("sha256").update(s).digest("base64url").slice(0, 22);

/** key → time the entry stops applying. Map keeps insertion order, oldest first. */
const seen = new Map<string, number>();
/** item + address → { count in this window, window end }. */
const perAddress = new Map<string, { count: number; until: number }>();

function prune(map: Map<string, unknown>, isExpired: (v: never) => boolean) {
  if (map.size < MAX_ENTRIES) return;
  for (const [k, v] of map) if (isExpired(v as never)) map.delete(k);
  // Still full (a flood of fresh entries): drop the oldest.
  const excess = map.size - Math.floor(MAX_ENTRIES * 0.9);
  if (excess > 0) {
    let i = 0;
    for (const k of map.keys()) {
      if (i++ >= excess) break;
      map.delete(k);
    }
  }
}

export function shouldCountView(req: ViewRequest, now = Date.now()): boolean {
  if (isBotAgent(req.userAgent)) return false;
  if (req.purpose && /prefetch|prerender|preview/i.test(req.purpose)) return false;

  // A visitor id from the browser identifies the reader across IP changes
  // (mobile networks); without one, fall back to address + browser.
  const visitor = req.visitorId ? `v:${req.visitorId}` : `a:${req.ip}|${req.userAgent ?? ""}`;
  const key = hash(`${req.contentId}|${visitor}`);
  const until = seen.get(key);
  if (until !== undefined && until > now) return false;

  const addrKey = hash(`${req.contentId}|${req.ip}`);
  const addr = perAddress.get(addrKey);
  if (addr && addr.until > now && addr.count >= MAX_PER_ADDRESS) return false;

  prune(seen, (v: number) => v <= now);
  prune(perAddress, (v: { until: number }) => v.until <= now);

  seen.delete(key); // re-insert so it moves to the newest end
  seen.set(key, now + VIEW_WINDOW_MS);
  if (addr && addr.until > now) addr.count += 1;
  else perAddress.set(addrKey, { count: 1, until: now + VIEW_WINDOW_MS });
  return true;
}

/** Test hook. */
export function resetViewCounter() {
  seen.clear();
  perAddress.clear();
}
