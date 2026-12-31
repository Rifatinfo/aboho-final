"use client";

import type { CSSProperties } from "react";
import { DataTable, formatNumber, Legend, useEntrance, vizColor, VisualFrame, withUnit } from "./shared";
import type { ChartData } from "./types";

/** Round axis steps covering the data. Bars always start at zero; a line may not when its values sit close together. */
function scale(values: number[], line: boolean) {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (!line || lo <= 0 || hi - lo > hi * 0.4) lo = Math.min(0, lo);
  hi = Math.max(hi, lo <= 0 ? 0 : hi);
  if (hi === lo) hi = lo + 1;
  const rough = (hi - lo) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= rough) ?? 10) * power;
  const min = Math.floor(lo / step) * step;
  const count = Math.max(1, Math.ceil((hi - min) / step - 1e-9));
  const ticks = Array.from({ length: count + 1 }, (_, i) => Number((min + i * step).toPrecision(12)));
  const max = ticks[ticks.length - 1]!;
  return { ticks, at: (v: number) => ((v - min) / (max - min)) * 100, zero: Math.max(0, min) };
}

const vars = (values: Record<string, string | number>) => values as CSSProperties;

export function ChartBlock({ data }: { data: ChartData }) {
  const ref = useEntrance<HTMLDivElement>();
  const { rows, series, unit } = data;
  const all = rows.flatMap((r) => r.values.filter((v): v is number => v !== null));
  if (!all.length) return null;

  const single = series.length === 1;
  const colorOf = (s: number, r?: number) => {
    const own = r === undefined ? 0 : rows[r]!.color;
    return single && own ? vizColor(own, 0) : vizColor(series[s]!.color, single ? 0 : s + 1);
  };

  return (
    <VisualFrame {...data}>
      <div ref={ref}>
        {!single && <Legend items={series.map((s, i) => ({ name: s.name, color: colorOf(i) }))} />}
        {data.style === "bar" ? <Bars data={data} all={all} colorOf={colorOf} /> : <Plot data={data} all={all} colorOf={colorOf} />}
      </div>
      <DataTable
        corner=""
        columns={series.map((s) => s.name || data.title || "মান")}
        rows={rows.map((r) => ({ label: r.label, cells: r.values.map((v) => (v === null ? "—" : withUnit(v, unit))) }))}
      />
    </VisualFrame>
  );
}

type PartProps = { data: ChartData; all: number[]; colorOf: (series: number, row?: number) => string };

/** Horizontal bars, each with its value beside it. */
function Bars({ data, all, colorOf }: PartProps) {
  const lo = Math.min(0, ...all);
  const span = Math.max(0, ...all) - lo || 1;
  const at = (v: number) => ((v - lo) / span) * 100;
  const zero = at(0);
  return (
    <ul className="space-y-3.5">
      {data.rows.map((row, r) => (
        <li key={r}>
          <p className="mb-1 text-[15px] leading-snug text-ink">{row.label}</p>
          <div className="space-y-0.5">
            {row.values.map((v, s) =>
              v === null ? null : (
                <div key={s} className="flex items-center gap-2" title={`${data.series[s]!.name ? `${data.series[s]!.name}: ` : ""}${withUnit(v, data.unit)}`}>
                  <div className="relative h-5 min-w-0 flex-1">
                    <span
                      className={`viz-bar absolute inset-y-0 ${v < 0 ? "rounded-l-[4px]" : "rounded-r-[4px]"}`}
                      style={vars({ left: `${Math.min(zero, at(v))}%`, width: `${Math.abs(at(v) - zero)}%`, background: colorOf(s, r), transformOrigin: v < 0 ? "right" : "left", "--i": Math.min(r, 12) })}
                    />
                  </div>
                  <span className="viz-fade w-[5.5em] shrink-0 text-sm font-semibold tabular-nums text-ink" style={vars({ "--i": Math.min(r, 12) })}>
                    {withUnit(v, data.unit)}
                  </span>
                </div>
              ),
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Columns and lines share the axes, the x labels and the hover readout. */
function Plot({ data, all, colorOf }: PartProps) {
  const { rows, series, unit } = data;
  const line = data.style === "line";
  const { ticks, at, zero } = scale(all, line);
  const n = rows.length;
  const x = (i: number) => ((i + 0.5) / n) * 100;
  // Long axes name every second, third… point so the labels never collide.
  const every = Math.ceil(n / 8);

  return (
    <div>
      {unit && <p className="mb-1 text-xs text-ink-muted">{unit}</p>}
      <div className="flex">
        <div className="relative mr-2 h-64 w-12 shrink-0 text-right text-xs tabular-nums text-ink-muted" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${at(t)}%` }}>
              {formatNumber(t)}
            </span>
          ))}
        </div>
        <div className="relative h-64 min-w-0 flex-1">
          {ticks.map((t) => (
            <span key={t} aria-hidden="true" className={`absolute inset-x-0 border-t ${t === 0 ? "border-ink/40" : "border-ink/10"}`} style={{ bottom: `${at(t)}%` }} />
          ))}
          {line && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="viz-line absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              {series.map((_, s) => (
                <path key={s} d={linePath(rows.map((r) => r.values[s] ?? null), x, at)} fill="none" stroke={colorOf(s)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          )}
          <div className="absolute inset-0 flex">
            {rows.map((row, r) => (
              <div
                key={r}
                tabIndex={0}
                role="img"
                aria-label={`${row.label}: ${series.map((s, i) => `${s.name} ${row.values[i] === null ? "—" : withUnit(row.values[i]!, unit)}`).join(", ")}`}
                className="group relative h-full min-w-0 flex-1 outline-none"
              >
                {line ? (
                  <>
                    <span className="absolute inset-y-0 left-1/2 hidden border-l border-ink/30 group-hover:block group-focus:block" />
                    {row.values.map((v, s) =>
                      v === null ? null : (
                        <span
                          key={s}
                          className={`viz-fade absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-[var(--background)] ${n > 14 ? "opacity-0 group-hover:opacity-100 group-focus:opacity-100" : ""}`}
                          style={vars({ bottom: `${at(v)}%`, background: colorOf(s), "--i": (r / n) * 12 })}
                        />
                      ),
                    )}
                  </>
                ) : (
                  <div className="absolute inset-y-0 left-[12%] right-[12%] flex justify-center gap-0.5 group-hover:opacity-80">
                    {row.values.map((v, s) => (
                      <span key={s} className="relative h-full min-w-0 max-w-10 flex-1">
                        {v !== null && (
                          <span
                            className={`viz-col absolute inset-x-0 ${v < zero ? "rounded-b-[4px]" : "rounded-t-[4px]"}`}
                            style={vars({ bottom: `${Math.min(at(v), at(zero))}%`, height: `${Math.abs(at(v) - at(zero))}%`, background: colorOf(s, r), transformOrigin: v < zero ? "top" : "bottom", "--i": Math.min(r, 12) })}
                          />
                        )}
                      </span>
                    ))}
                  </div>
                )}
                <Readout edge={r < n / 4 ? "left" : r >= (n * 3) / 4 ? "right" : null}>
                  <span className="block font-semibold">{row.label}</span>
                  {series.map((s, i) => (
                    <span key={i} className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap">
                      <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: colorOf(i, r) }} />
                      {s.name && `${s.name}: `}
                      <b className="tabular-nums">{row.values[i] === null ? "—" : withUnit(row.values[i]!, unit)}</b>
                    </span>
                  ))}
                </Readout>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-14 mt-2 flex text-xs leading-tight text-ink-muted" aria-hidden="true">
        {rows.map((row, r) => (
          <span key={r} className="relative min-w-0 flex-1 text-center">
            {every === 1 ? <span className="block break-words px-0.5">{row.label}</span> : r % every === 0 && <span className="block w-max max-w-20 truncate" style={{ marginLeft: "50%", transform: "translateX(-50%)" }}>{row.label}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function Readout({ edge, children }: { edge: "left" | "right" | null; children: React.ReactNode }) {
  const place = edge === "left" ? "left-0" : edge === "right" ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <span className={`pointer-events-none absolute top-0 z-10 hidden rounded-md border border-ink/15 bg-white px-3 py-2 text-left text-sm text-ink shadow-lg group-hover:block group-focus:block ${place}`}>{children}</span>
  );
}

/** Missing values break the line instead of being drawn as zero. */
function linePath(values: (number | null)[], x: (i: number) => number, at: (v: number) => number): string {
  let pen = false;
  return values
    .map((v, i) => {
      if (v === null) {
        pen = false;
        return "";
      }
      const command = `${pen ? "L" : "M"}${x(i).toFixed(3)} ${(100 - at(v)).toFixed(3)}`;
      pen = true;
      return command;
    })
    .join("");
}
