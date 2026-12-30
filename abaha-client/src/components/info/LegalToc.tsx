"use client";

import { useEffect, useState } from "react";
import { toBengaliDigits } from "@/utils/bengali";

/** The সূচিপত্র beside a legal page; the section being read is highlighted. */
export function LegalToc({ items }: { items: { id: string; title: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
        // The first section (in page order) inside the reading band wins.
        const first = items.find((i) => visible.has(i.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-labelledby="legal-toc">
      <h2 id="legal-toc" className="border-b-2 border-brand pb-[5px] text-[15px] font-semibold text-brand">
        সূচিপত্র
      </h2>
      <ol className="mt-[9px]">
        {items.map((item, i) => {
          const current = item.id === active;
          return (
            <li key={item.id} className="border-b border-ink-line">
              <a
                href={`#${item.id}`}
                onClick={() => setActive(item.id)}
                aria-current={current ? "location" : undefined}
                className={`flex items-baseline pb-[15px] pt-[9px] text-[15px] leading-[22.4px] transition-colors duration-150 hover:text-brand ${
                  current ? "font-semibold text-brand" : "text-ink-muted"
                }`}
              >
                <span aria-hidden="true" className={`w-8 shrink-0 text-sm ${current ? "text-brand" : "text-brand/50"}`}>
                  {toBengaliDigits(String(i + 1))}
                </span>
                {item.title}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
