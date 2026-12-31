"use client";

import { useEffect, useRef, useState } from "react";
import { VisualFrame } from "./shared";
import type { ScrollData } from "./types";

/** A picture (map, photo, chart image) stays in place and changes as the text cards scroll over it. */
export function ScrollBlock({ data }: { data: ScrollData }) {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const cards = Array.from(root.current?.children ?? []);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(cards.indexOf(entry.target));
      },
      { rootMargin: "-55% 0px -45% 0px" },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  // A step without its own picture keeps the one before it.
  const { steps } = data;
  let shown = -1;
  for (let i = 0; i <= active; i++) if (steps[i]?.image) shown = i;
  if (shown < 0) shown = steps.findIndex((s) => s.image);

  return (
    <VisualFrame {...data}>
      <div className="relative">
        {shown >= 0 && (
          <div className="sticky top-18 h-[calc(100svh-6rem)] max-h-[46rem] overflow-hidden rounded-md bg-canvas">
            {steps.map(
              (step, i) =>
                step.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- media library image of any size
                  <img
                    key={i}
                    src={step.image.url}
                    alt={step.alt || step.image.alt || ""}
                    aria-hidden={i !== shown}
                    loading="lazy"
                    className={`absolute inset-0 h-full w-full transition-opacity duration-700 motion-reduce:transition-none ${data.fit === "cover" ? "object-cover" : "object-contain"} ${i === shown ? "opacity-100" : "opacity-0"}`}
                  />
                ),
            )}
          </div>
        )}
        <ol ref={root} className={shown >= 0 ? "pointer-events-none relative -mt-[calc(min(100svh-6rem,46rem)*0.4)] pb-[12svh]" : "space-y-4"}>
          {steps.map((step, i) => (
            <li key={i} className={shown >= 0 ? "flex min-h-[80svh] items-start px-3 last:min-h-0 md:px-6" : ""}>
              {(step.heading || step.text) && (
                <div className={`pointer-events-auto max-w-md rounded-md border bg-white/95 p-5 shadow-lg transition-colors duration-300 ${i === active ? "border-brand" : "border-ink/15"}`}>
                  {step.heading && <p className="font-display text-lg font-bold leading-snug text-ink">{step.heading}</p>}
                  {step.text && <p className={`whitespace-pre-line text-base leading-[1.75] text-ink ${step.heading ? "mt-1.5" : ""}`}>{step.text}</p>}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </VisualFrame>
  );
}
