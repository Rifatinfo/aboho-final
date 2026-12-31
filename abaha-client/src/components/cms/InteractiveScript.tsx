"use client";

import { useEffect } from "react";
import type { CmsInteractive } from "@/types/cms";

const MARK = "data-article-interactive";

/** How much of the site header stays pinned while reading (its logo row scrolls away). */
function pinnedHeaderHeight(): number {
  const header = document.querySelector<HTMLElement>("[data-site-header]");
  if (!header) return 0;
  const style = getComputedStyle(header);
  if (style.position !== "sticky" && style.position !== "fixed") return 0;
  return Math.max(0, Math.round(header.getBoundingClientRect().height + (parseFloat(style.top) || 0)));
}

/**
 * Runs the animation uploaded for this one article (CMS → Interactive).
 *
 * Such a script is plain JavaScript that works on the finished page and has no
 * way to switch itself off, so it must not outlive the article: links on this
 * page load the next page in full, and any other in-app navigation reloads.
 * Render it after the article body. `data-top` tells the script how much of the
 * screen's top the site menu covers.
 */
export function InteractiveScript({ interactive }: { interactive: CmsInteractive }) {
  const { src } = interactive;
  const styles = interactive.styles.join("\n");

  useEffect(() => {
    // A pending reload means React only re-ran the effect (development strict mode).
    window.clearTimeout(window.__articleInteractiveExit);

    if (!document.querySelector(`script[${MARK}]`)) {
      for (const href of styles.split("\n").filter(Boolean)) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        link.setAttribute(MARK, "");
        document.head.append(link);
      }
      const script = document.createElement("script");
      if (/\.mjs$/i.test(src)) script.type = "module";
      script.src = src;
      script.async = true;
      script.dataset.top = String(pinnedHeaderHeight());
      script.setAttribute(MARK, "");
      document.body.append(script);
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      event.preventDefault(); // next/link leaves prevented clicks alone
      location.assign(url);
    };
    window.addEventListener("click", onClick, true);

    return () => {
      window.removeEventListener("click", onClick, true);
      window.__articleInteractiveExit = window.setTimeout(() => location.reload(), 0);
    };
  }, [src, styles]);

  return null;
}

declare global {
  interface Window {
    __articleInteractiveExit?: number;
  }
}
