'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { misinfoByPlatform, verdictLabels, verdictsByMonth } from '@/data/factcheck';
import { toBengaliDigits } from '@/utils/bengali';

/** Same values as the --color-verdict-* tokens in globals.css (SVG fills can't read Tailwind classes). */
// The verdict tokens (CSS variables), so the bars are lifted in the dark theme.
const colors = { false: 'var(--color-verdict-false)', misleading: 'var(--color-verdict-misleading)', partial: 'var(--color-verdict-partial)', true: 'var(--color-verdict-true)' } as const;
type StackKey = keyof typeof colors;
const bn = (v: unknown) => toBengaliDigits(String(v));
const label = (name: unknown) => verdictLabels[String(name) as StackKey] ?? String(name);

/** Stacked monthly verdict counts (জুন–অক্টোবর). */
export function VerdictTrendChart() {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={verdictsByMonth} margin={{ top: 16, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={bn} tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(v, name) => [bn(v), label(name)]}
            cursor={{ fill: 'rgba(11,74,99,0.06)' }}
            // Theme tokens (CSS variables) so the chart follows the light / dark theme.
            contentStyle={{ border: '1px solid var(--line)', borderRadius: 0, fontSize: 12, background: 'var(--background)', color: 'var(--foreground)' }}
          />
          <Legend formatter={label} wrapperStyle={{ fontSize: 12 }} />
          {(Object.keys(colors) as StackKey[]).map((k) => (
            <Bar key={k} dataKey={k} stackId="v" fill={colors[k]} maxBarSize={44} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars: false claims by platform, on the dark brand band. */
export function PlatformChart() {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={misinfoByPlatform} layout="vertical" margin={{ top: 0, right: 32, left: 8, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="platform" width={84} tick={{ fontSize: 13, fill: '#ffffff' }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(v) => [bn(v), 'দাবি']}
            cursor={{ fill: 'rgba(255,255,255,0.08)' }}
            contentStyle={{ border: 'none', borderRadius: 0, fontSize: 12 }}
          />
          <Bar dataKey="count" fill="#2bb3d6" maxBarSize={26} label={{ position: 'right', fill: '#ffffff', fontSize: 12, formatter: bn }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
