"use client";

import { formatNumber, useEntrance, vizColor, VisualFrame } from "./shared";
import type { StatsData } from "./types";

/** Big numbers that count up as they come into view. */
export function StatsBlock({ data }: { data: StatsData }) {
  const ref = useEntrance<HTMLDivElement>((root) => {
    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-count]"), (el, i) => ({ node: el.firstChild, value: data.items[i]!.value }));
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      const eased = 1 - (1 - t) ** 3;
      for (const { node, value } of targets) {
        if (!node) continue;
        const decimals = 10 ** Math.min(2, (String(value).split(".")[1] ?? "").length);
        node.nodeValue = formatNumber(t === 1 ? value : Math.round(value * eased * decimals) / decimals);
      }
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return (
    <VisualFrame {...data}>
      <div ref={ref} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-x-6 gap-y-7 border-y border-ink/15 py-6">
        {data.items.map((item, i) => (
          <div key={i} className="viz-rise text-center" style={{ "--i": i } as React.CSSProperties}>
            <p className="font-display text-4xl font-black leading-tight md:text-5xl" style={{ color: item.color && item.color !== 9 ? vizColor(item.color, 0) : "var(--brand)" }}>
              {item.prefix}
              <span data-count="">{formatNumber(item.value)}</span>
              {item.suffix && <span className="text-[0.6em]">{/^[%°+]/.test(item.suffix) ? "" : " "}{item.suffix}</span>}
            </p>
            {item.label && <p className="mt-1.5 text-[15px] leading-snug text-ink-muted">{item.label}</p>}
          </div>
        ))}
      </div>
    </VisualFrame>
  );
}
