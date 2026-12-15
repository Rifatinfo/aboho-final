"use client";

import { useSyncExternalStore } from "react";
import { env } from "@/lib/env";

/**
 * View counting for detail pages. The server decides what counts (one view
 * per reader per item per 30 minutes, no bots); the browser only reports the
 * page view and shows the total the server sends back, so the number on the
 * page is the real one even when the page itself was served from cache.
 */

const counts = new Map<string, number>();
const listeners = new Set<() => void>();

function publish(slug: string, views: number) {
  if (counts.get(slug) === views) return;
  counts.set(slug, views);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A random id kept in this browser, so the server can tell repeat views apart. */
function visitorId(): string | undefined {
  const KEY = "abaha-vid";
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return undefined; // storage blocked: the server falls back to address + browser
  }
}

/** Reports one page view and publishes the server's total. Fire-and-forget. */
export async function reportView(slug: string): Promise<void> {
  const vid = visitorId();
  const url = `${env.apiUrl}/public/content/${encodeURIComponent(slug)}/view${vid ? `?v=${vid}` : ""}`;
  try {
    // No body or custom headers: a "simple" request needs no CORS preflight.
    const res = await fetch(url, { method: "POST", keepalive: true, cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as { data?: { views?: unknown } };
    if (typeof json.data?.views === "number") publish(slug, json.data.views);
  } catch {
    // Network error or blocked by an extension: the page keeps the server-rendered count.
  }
}

/** The item's view count: the server-rendered number until the live total arrives. */
export function useLiveViews(slug: string, initial: number): number {
  const live = useSyncExternalStore(
    subscribe,
    () => counts.get(slug),
    () => undefined,
  );
  return live ?? initial;
}
