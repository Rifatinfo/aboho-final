"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { DataTable, formatNumber, useEntrance, vizColor, VisualFrame, withUnit } from "./shared";
import type { TabsData } from "./types";

/** The same whole split in different ways: pick a tab and the bar re-divides itself. */
export function TabsBlock({ data }: { data: TabsData }) {
  const { tabs, series, unit, markerValue, markerLabel } = data;
  const [active, setActive] = useState(0);
  const id = useId();
  const ref = useEntrance<HTMLDivElement>();
  const tab = tabs[active] ?? tabs[0]!;
  const numbers = series.length > 0 && tabs.some((t) => t.values.some((v) => v !== null));
  const total = tab.values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
  const colorOf = (s: number) => vizColor(series[s]!.color, s + 1);
  const marker = markerValue !== null && total > 0 && markerValue < total ? (markerValue / total) * 100 : null;

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + tabs.length) % tabs.length;
    setActive(next);
    e.currentTarget.querySelectorAll("button")[next]?.focus();
  };

  return (
    <VisualFrame {...data}>
      <div ref={ref}>
        <div role="tablist" aria-label={data.title || "তুলনা"} onKeyDown={onKey} className="flex flex-wrap gap-2">
          {tabs.map((t, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              id={`${id}-t${i}`}
              aria-controls={`${id}-p${i}`}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`rounded-full border px-4 py-1.5 text-[15px] font-semibold transition-colors duration-150 ${
                i === active ? "border-transparent bg-brand text-white" : "border-ink/25 text-ink hover:border-brand hover:text-brand"
              }`}
            >
              {t.label || formatNumber(i + 1)}
            </button>
          ))}
        </div>

        {numbers && (
          <div className="mt-5">
            <div className={`relative ${marker !== null ? "pb-6" : ""}`}>
              <div className="viz-bar flex h-10 w-full overflow-hidden rounded-[4px]" style={{ transformOrigin: "left" }} aria-hidden="true">
                {series.map((s, i) => {
                  const share = total ? ((tab.values[i] ?? 0) / total) * 100 : 0;
                  return (
                    <span
                      key={i}
                      title={`${s.name}: ${withUnit(tab.values[i] ?? 0, unit)}`}
                      className="h-full shrink-0 transition-[width] duration-700 ease-out motion-reduce:transition-none"
                      // The gap is a page-coloured edge, so widths stay true to the values.
                      style={{ width: `${share}%`, background: colorOf(i), boxShadow: share ? "inset -2px 0 0 var(--background)" : undefined }}
                    />
                  );
                })}
              </div>
              {marker !== null && (
                <div className="absolute -top-1.5 bottom-0 border-l-2 border-dashed border-ink transition-[left] duration-700 motion-reduce:transition-none" style={{ left: `${marker}%` }}>
                  <span className={`absolute bottom-0 whitespace-nowrap px-1.5 text-xs text-ink ${marker > 50 ? "right-0" : "left-0"}`}>
                    {markerLabel} {formatNumber(markerValue!)}
                  </span>
                </div>
              )}
            </div>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-5 gap-y-2" aria-live="polite">
              {series.map((s, i) => (
                <li key={i} className="flex items-baseline gap-2 text-[15px] text-ink">
                  <span aria-hidden="true" className="h-3 w-3 shrink-0 translate-y-px rounded-[3px]" style={{ background: colorOf(i) }} />
                  <span className="min-w-0 flex-1">{s.name}</span>
                  <b className="tabular-nums">{tab.values[i] == null ? "—" : withUnit(tab.values[i]!, unit)}</b>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tabs.map((t, i) => (
          <div key={i} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} hidden={i !== active} className="viz-panel mt-5">
            {t.image && (
              // eslint-disable-next-line @next/next/no-img-element -- media library image of any size
              <img src={t.image.url} alt={t.image.alt ?? t.label} width={t.image.width ?? undefined} height={t.image.height ?? undefined} loading="lazy" className="h-auto w-full bg-canvas" />
            )}
            {t.text && <p className={`whitespace-pre-line text-[17px] leading-[1.8] text-ink ${t.image ? "mt-3" : ""}`}>{t.text}</p>}
          </div>
        ))}
      </div>
      {numbers && (
        <DataTable
          corner=""
          columns={tabs.map((t, i) => t.label || formatNumber(i + 1))}
          rows={series.map((s, i) => ({ label: s.name, cells: tabs.map((t) => (t.values[i] == null ? "—" : withUnit(t.values[i]!, unit))) }))}
        />
      )}
    </VisualFrame>
  );
}
