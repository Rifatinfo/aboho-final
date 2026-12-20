"use client";

import { useEffect, useRef, useState } from "react";

// Validated pair (dataviz validator, light surface): CVD ΔE 19.8, normal ΔE 26.5.
const SUBMITTED = "#d08a2c";
const APPROVED = "#1f7fa3";

type Week = { weekStart: string; submitted: number; approved: number; returned: number };

/** Submissions and approvals per week (grouped bars), with a hover readout and a table for screen readers. */
export function WeeklyFlowChart({ weeks }: { weeks: Week[] }) {
  const [hover, setHover] = useState<number | null>(null);
  // Drawn at the container's real width so axis text keeps its size on phones.
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const height = 190;
  const pad = { top: 12, right: 8, bottom: 26, left: 26 };
  const max = Math.max(3, ...weeks.flatMap((w) => [w.submitted, w.approved]));
  const niceMax = Math.ceil(max / 3) * 3;
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const slot = plotW / weeks.length;
  const barW = Math.min(18, (slot - 14) / 2);
  const y = (v: number) => pad.top + plotH - (v / niceMax) * plotH;
  const ticks = [0, niceMax / 3, (niceMax * 2) / 3, niceMax];
  const label = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
  const total = (k: "submitted" | "approved") => weeks.reduce((n, w) => n + w[k], 0);
  const active = hover !== null ? weeks[hover] : null;

  const bar = (x: number, v: number, fill: string, dim: boolean) => {
    const h = Math.max(0, y(0) - y(v));
    if (h <= 0) return null;
    const r = Math.min(4, barW / 2, h);
    return (
      <path
        d={`M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + barW - r} Q${x + barW},${y(v)} ${x + barW},${y(v) + r} V${y(0)} Z`}
        fill={fill}
        opacity={dim ? 0.4 : 1}
      />
    );
  };

  return (
    <figure className="relative">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SUBMITTED }} aria-hidden="true" /> Submitted <span className="tnum text-muted">{total("submitted")}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: APPROVED }} aria-hidden="true" /> Approved <span className="tnum text-muted">{total("approved")}</span>
        </span>
      </div>
      <div ref={boxRef}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block max-w-full" role="img" aria-label="Pieces submitted and approved per week, last 8 weeks" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--line-soft)" strokeWidth={1} />
              <text x={pad.left - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={10.5} fill="var(--faint)" className="tnum">
                {t}
              </text>
            </g>
          ))}
          {weeks.map((w, i) => {
            const center = pad.left + i * slot + slot / 2;
            const dim = hover !== null && hover !== i;
            return (
              <g key={w.weekStart} onMouseEnter={() => setHover(i)}>
                <rect x={pad.left + i * slot} y={pad.top} width={slot} height={plotH} fill="transparent" />
                {/* 2px surface gap between the pair */}
                {bar(center - barW - 1, w.submitted, SUBMITTED, dim)}
                {bar(center + 1, w.approved, APPROVED, dim)}
                {(slot >= 56 || i % 2 === 1 || i === weeks.length - 1) && (
                  <text x={center} y={height - 8} textAnchor="middle" fontSize={10.5} fill="var(--faint)">
                    {label(w.weekStart)}
                  </text>
                )}
              </g>
            );
          })}
          <line x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth={1} />
        </svg>
      </div>
      {active && hover !== null && (
        <div
          role="status"
          className="pointer-events-none absolute top-6 rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12px] shadow-sm"
          style={{ left: `clamp(0px, calc(${((pad.left + hover * slot + slot / 2) / width) * 100}% - 65px), calc(100% - 140px))` }}
        >
          <p className="font-medium text-ink">Week of {label(active.weekStart)}</p>
          <p className="tnum text-ink-2">{active.submitted} submitted</p>
          <p className="tnum text-ink-2">{active.approved} approved</p>
          <p className="tnum text-muted">{active.returned} sent back</p>
        </div>
      )}
      <table className="sr-only">
        <caption>Pieces per week</caption>
        <thead>
          <tr>
            <th>Week of</th>
            <th>Submitted</th>
            <th>Approved</th>
            <th>Sent back</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.weekStart}>
              <th>{label(w.weekStart)}</th>
              <td>{w.submitted}</td>
              <td>{w.approved}</td>
              <td>{w.returned}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
