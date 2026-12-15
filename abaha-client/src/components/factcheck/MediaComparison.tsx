import { mediaComparison } from '@/data/factcheck';

const framingStyle: Record<string, string> = {
  নিরপেক্ষ: 'text-verdict-true',
  অতিরঞ্জিত: 'text-verdict-false',
  অসম্পূর্ণ: 'text-verdict-misleading',
};

/** "একই ঘটনা, তিন রকম শিরোনাম" — the side-by-side headline comparison. */
export function MediaComparison() {
  return (
    <div className="border border-line">
      <div className="flex flex-col gap-1 border-b border-line bg-canvas px-5 py-4 md:flex-row md:items-baseline md:justify-between">
        <h3 className="font-display text-xl font-bold text-ink">{mediaComparison.topic}</h3>
        <p className="text-xs text-ink-muted">ঘটনা: {mediaComparison.event}</p>
      </div>
      <div className="grid md:grid-cols-3 md:divide-x md:divide-line">
        {mediaComparison.outlets.map((o) => (
          <div key={o.outlet} className="border-b border-line p-5 md:border-b-0">
            <p className="text-xs font-semibold text-ink-muted">{o.outlet}</p>
            <p className="mt-2 font-display text-lg font-bold leading-snug text-ink">“{o.headline}”</p>
            <p className={`mt-3 text-xs font-bold ${framingStyle[o.framing] ?? 'text-ink-muted'}`}>উপস্থাপন: {o.framing}</p>
          </div>
        ))}
      </div>
      <p className="border-t border-line bg-brand/5 px-5 py-4 text-sm leading-relaxed text-ink">
        <span className="font-bold text-brand">আবহের পর্যবেক্ষণ: </span>
        {mediaComparison.finding}
      </p>
    </div>
  );
}
