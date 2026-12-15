"use client";

import { useEffect, useState } from "react";
import { env } from "@/lib/env";
import type { CmsCard } from "@/types/cms";
import { LATEST_QUERY, toLatestItem, type LatestItem } from "./latest";

/** Shared by the desktop and mobile menus, so opening one after the other doesn't fetch twice. */
let cached: { at: number; items: LatestItem[] } | null = null;
const FRESH_MS = 30_000;

/**
 * The menu's সর্বশেষ list. Starts with what the page was rendered with, then
 * refetches the newest stories whenever a menu opens (the component mounts),
 * so a reader who has been browsing for a while still sees what was just
 * published, with up-to-date "x minutes ago" labels.
 */
export function useLatest(initial: LatestItem[]): LatestItem[] {
  const [items, setItems] = useState<LatestItem[]>(() => (cached && cached.items.length ? cached.items : initial));

  useEffect(() => {
    if (cached && Date.now() - cached.at < FRESH_MS) return;
    const controller = new AbortController();
    fetch(`${env.apiUrl}/public${LATEST_QUERY}`, { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<{ data?: { items?: CmsCard[] } }>) : null))
      .then((body) => {
        const list = body?.data?.items?.map(toLatestItem);
        if (!list?.length) return; // keep what we have
        cached = { at: Date.now(), items: list };
        setItems(list);
      })
      .catch(() => {
        /* offline or aborted: keep the rendered list */
      });
    return () => controller.abort();
  }, []);

  return items;
}
