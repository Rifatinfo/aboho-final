"use client";

import { useEffect } from "react";
import { reportView } from "@/lib/live-views";

/**
 * Reports a view of a CMS item (feeds "বার পঠিত", "most read" and "most
 * watched"). The server ignores repeat views and bots, so this simply reports
 * every real page view. A page opened in a background tab or prerendered is
 * only reported once the reader actually sees it.
 */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    if (document.visibilityState === "visible") {
      void reportView(slug);
      return;
    }
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      void reportView(slug);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [slug]);
  return null;
}
