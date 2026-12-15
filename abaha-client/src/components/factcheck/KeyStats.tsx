import { keyStats } from '@/data/factcheck';

/** The three headline numbers, on the dark brand band. */
export function KeyStats() {
  return (
    <dl className="divide-y divide-white/20 border-y border-white/20">
      {keyStats.map((s) => (
        <div key={s.label} className="flex items-baseline gap-5 py-5">
          <dd className="w-28 shrink-0 font-display text-5xl font-black text-white">{s.value}</dd>
          <dt>
            <span className="block font-semibold text-white">{s.label}</span>
            <span className="text-xs text-white/60">{s.note}</span>
          </dt>
        </div>
      ))}
    </dl>
  );
}
