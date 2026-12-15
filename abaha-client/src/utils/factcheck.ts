import {
  caseStudies,
  factChecks,
  featuredAnalysis,
  investigationHero,
  investigativeReports,
  mediaReports,
  type CaseStudy,
  type FactCheck,
  type InvestigativeReport,
} from '../data/factcheck';

type Investigation = typeof investigationHero;
type MediaReport = (typeof mediaReports)[number];
type Analysis = typeof featuredAnalysis;

/** Everything that opens on `/fact-check/[id]`. IDs are unique across these lists (fc-, inv-, mw-, an-, cs-, ir-). */
export type FactEntry =
  | { kind: 'claim'; item: FactCheck }
  | { kind: 'investigation'; item: Investigation }
  | { kind: 'media'; item: MediaReport }
  | { kind: 'analysis'; item: Analysis }
  | { kind: 'case'; item: CaseStudy }
  | { kind: 'report'; item: InvestigativeReport };

export type FactKind = FactEntry['kind'];

/** Label shown above headlines, and the listing tab each kind belongs to. */
export const factKinds: Record<FactKind, { label: string; tab: string }> = {
  claim: { label: 'ফ্যাক্ট চেক', tab: 'factcheck' },
  investigation: { label: 'বিশেষ অনুসন্ধান', tab: 'all' },
  media: { label: 'মিডিয়া ওয়াচ', tab: 'media' },
  analysis: { label: 'বিশ্লেষণ', tab: 'analysis' },
  case: { label: 'কেইস স্টাডি', tab: 'cases' },
  report: { label: 'অনুসন্ধানী প্রতিবেদন', tab: 'cases' },
};

const entries: FactEntry[] = [
  { kind: 'investigation', item: investigationHero },
  ...factChecks.map((item) => ({ kind: 'claim' as const, item })),
  ...mediaReports.map((item) => ({ kind: 'media' as const, item })),
  { kind: 'analysis', item: featuredAnalysis },
  ...caseStudies.map((item) => ({ kind: 'case' as const, item })),
  ...investigativeReports.map((item) => ({ kind: 'report' as const, item })),
];

export function getFactEntry(id: string): FactEntry | undefined {
  return entries.find((e) => e.item.id === id);
}

export function allFactEntryIds(): string[] {
  return entries.map((e) => e.item.id);
}

/** The common fields every kind can show as a headline, summary and picture. */
export function factSummary(entry: FactEntry): { id: string; title: string; summary: string; date: string; image: string } {
  const { kind, item } = entry;
  switch (kind) {
    case 'claim':
      return { id: item.id, title: item.headline, summary: `দাবি: “${item.claim}”`, date: item.date, image: item.image };
    case 'investigation':
      return { id: item.id, title: item.title, summary: item.summary, date: item.date, image: item.image };
    case 'media':
      return { id: item.id, title: item.title, summary: item.summary, date: item.date, image: item.image };
    case 'analysis':
      return { id: item.id, title: item.title, summary: item.summary, date: item.date, image: item.image };
    case 'case':
      return { id: item.id, title: item.title, summary: item.context, date: item.date, image: item.cover };
    case 'report':
      return { id: item.id, title: item.title, summary: item.summary, date: item.date, image: item.image };
  }
}

export type FactTeaser = ReturnType<typeof factSummary> & { label: string };

/** Other pieces to read next: the same kind first, then everything else. */
export function relatedFacts(entry: FactEntry, count: number): FactTeaser[] {
  const others = entries.filter((e) => e.item.id !== entry.item.id);
  const ordered = [...others.filter((e) => e.kind === entry.kind), ...others.filter((e) => e.kind !== entry.kind)];
  return ordered.slice(0, count).map((e) => ({ ...factSummary(e), label: factKinds[e.kind].label }));
}
