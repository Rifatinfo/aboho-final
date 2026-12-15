"use client";

import Link from "next/link";
import { useState } from "react";

/** Published-per-day bars for the last 30 days, with a hover readout. */
export function PublishingChart({ days }: { days: { date: string; published: number; created: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720;
  const height = 200;
  const pad = { top: 12, right: 8, bottom: 26, left: 30 };
  const max = Math.max(4, ...days.map((d) => d.published));
  const niceMax = Math.ceil(max / 4) * 4;
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const slot = plotW / days.length;
  const barW = Math.max(3, slot - 2); // 2px surface gap between bars
  const y = (v: number) => pad.top + plotH - (v / niceMax) * plotH;
  const ticks = [0, niceMax / 4, niceMax / 2, (niceMax * 3) / 4, niceMax];
  const label = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short" });
  const active = hover !== null ? days[hover] : null;

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Items published per day over the last 30 days" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--line-soft)" strokeWidth={1} />
            <text x={pad.left - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={10.5} fill="var(--faint)" className="tnum">
              {t}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = pad.left + i * slot + (slot - barW) / 2;
          const h = Math.max(0, y(0) - y(d.published));
          const r = Math.min(4, barW / 2, h);
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)}>
              {/* Hit target is the full column, larger than the bar. */}
              <rect x={pad.left + i * slot} y={pad.top} width={slot} height={plotH} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${y(0)} V${y(d.published) + r} Q${x},${y(d.published)} ${x + r},${y(d.published)} H${x + barW - r} Q${x + barW},${y(d.published)} ${x + barW},${y(d.published) + r} V${y(0)} Z`}
                  fill="var(--brand)"
                  opacity={hover === null || hover === i ? 1 : 0.45}
                />
              )}
              {(i === days.length - 1 || (i % 7 === 0 && i < days.length - 3)) && (
                <text x={pad.left + i * slot + slot / 2} y={height - 8} textAnchor="middle" fontSize={10.5} fill="var(--faint)">
                  {label(d.date)}
                </text>
              )}
            </g>
          );
        })}
        <line x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth={1} />
      </svg>
      {active && hover !== null && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12px] shadow-sm"
          style={{ left: `clamp(0px, calc(${((pad.left + hover * slot + slot / 2) / width) * 100}% - 60px), calc(100% - 130px))` }}
        >
          <p className="font-medium text-ink">{label(active.date)}</p>
          <p className="tnum text-ink-2">{active.published} published</p>
          <p className="tnum text-muted">{active.created} created</p>
        </div>
      )}
      <table className="sr-only">
        <caption>Items published and created per day</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th>{d.date}</th>
              <td>{d.published} published</td>
              <td>{d.created} created</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Content per category: a ranked bar list (magnitude, one hue). */
export function CategoryBars({ rows }: { rows: { id: string; name: string; total: number; published: number }[] }) {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...sorted.map((r) => r.total));
  return (
    <ul className="space-y-1">
      {sorted.map((row) => (
        <li key={row.id}>
          <Link
            href={`/admin/content?categoryId=${row.id}`}
            title={`${row.name}: ${row.total} items, ${row.published} published`}
            className="group grid grid-cols-[minmax(0,9.5rem)_1fr_2.5rem] items-center gap-3 rounded px-1 py-1 hover:bg-paper"
          >
            <span className="truncate font-bn text-[14px] text-ink-2 group-hover:text-brand">{row.name}</span>
            <span className="relative h-3 rounded-r-[4px] bg-line-soft">
              <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-brand/35" style={{ width: `${(row.total / max) * 100}%` }} />
              <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-brand" style={{ width: `${(row.published / max) * 100}%` }} />
            </span>
            <span className="tnum text-right text-[12.5px] text-muted">{row.total}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
