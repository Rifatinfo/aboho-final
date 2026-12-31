"use client";

import { useEffect, useRef, type ReactNode } from "react";

const bn = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
export const formatNumber = (value: number) => bn.format(value);
/** ৪২%, ১২ জন: signs sit tight, words get a space. */
export const withUnit = (value: number, unit: string) => `${formatNumber(value)}${unit ? (/^[%°]/.test(unit) ? unit : ` ${unit}`) : ""}`;

/** Colour of a series or row: the editor's choice, or the next one in the fixed order. */
export function vizColor(choice: number, auto: number): string {
  const slot = choice || auto;
  return slot === 0 ? "var(--brand)" : slot === 9 ? "var(--viz-grey)" : `var(--viz-${slot})`;
}

/**
 * Plays a block's entrance once it scrolls into view. The server sends it in
 * its finished state, so it is complete without JavaScript, in print and with
 * reduced motion; the script only rewinds blocks that are still below the fold.
 * The motion itself is CSS (globals.css, "Animated article blocks").
 */
export function useEntrance<T extends HTMLElement>(onPlay?: (el: T) => void) {
  const ref = useRef<T>(null);
  const play = useRef(onPlay);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight * 0.8) return;
    el.dataset.entrance = "wait";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        el.dataset.entrance = "play";
        play.current?.(el);
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(el);
    const finish = () => {
      observer.disconnect();
      delete el.dataset.entrance;
    };
    window.addEventListener("beforeprint", finish);
    return () => {
      window.removeEventListener("beforeprint", finish);
      finish();
    };
  }, []);
  return ref;
}

/** Wraps an ordinary block (table, pull quote) so it can animate in. */
export function Entrance({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useEntrance<HTMLDivElement>();
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Title, introduction and source around a block. */
export function VisualFrame({ title, intro, source, children }: { title: string; intro: string; source: string; children: ReactNode }) {
  return (
    <figure className="clear-both py-2 leading-normal" aria-label={title || undefined}>
      {title && <p className="font-display text-xl font-bold leading-snug text-ink md:text-2xl">{title}</p>}
      {intro && <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-ink-muted">{intro}</p>}
      <div className={title || intro ? "mt-5" : undefined}>{children}</div>
      {source && <figcaption className="mt-3 text-xs leading-relaxed text-ink-muted">সূত্র: {source}</figcaption>}
    </figure>
  );
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink">
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-3 w-3 rounded-[3px]" style={{ background: item.color }} />
          {item.name}
        </li>
      ))}
    </ul>
  );
}

/** The same numbers as a plain table, for screen readers and close reading. */
export function DataTable({ corner, columns, rows }: { corner: string; columns: string[]; rows: { label: string; cells: string[] }[] }) {
  return (
    <details className="mt-3 text-sm text-ink-muted">
      <summary className="w-fit cursor-pointer underline-offset-4 hover:text-brand hover:underline">সংখ্যাগুলো টেবিলে দেখুন</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-left text-ink">
          <thead>
            <tr>
              <th className="border-b border-ink/30 py-1.5 pr-3 font-semibold">{corner}</th>
              {columns.map((c, i) => (
                <th key={i} className="border-b border-ink/30 px-3 py-1.5 text-right font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th className="border-b border-ink/10 py-1.5 pr-3 font-normal">{row.label}</th>
                {row.cells.map((cell, j) => (
                  <td key={j} className="border-b border-ink/10 px-3 py-1.5 text-right tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
