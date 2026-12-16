import { SubNav } from '@/components/shared/SubNav';
import { InvestigationHero } from './InvestigationHero';
import { NewsroomHeading } from './NewsroomHeading';
import { FactCheckCard } from './FactCheckCard';
import { VerdictBadge } from './VerdictBadge';
import { MediaWatch } from './MediaWatch';
import { AnalysisSection } from './AnalysisSection';
import { CaseStudyCard } from './CaseStudyCard';
import { FactTeaserGrid } from './FactTeaserGrid';
import {
  verdictOrder,
  type CaseStudy,
  type FactCheck,
  type InvestigativeReport,
  type featuredAnalysis,
  type investigationHero,
  type mediaReports,
} from '@/data/factcheck';
import { ROUTES } from '@/constants/routes';

/** The /fact-check route composed by the CMS. */
export interface FactCheckPageData {
  tabs: { id: string; label: string }[];
  investigation?: typeof investigationHero;
  checks: FactCheck[];
  mediaReports: typeof mediaReports;
  analysis: typeof featuredAnalysis | null;
  cases: CaseStudy[];
  reports: InvestigativeReport[];
}

/** `/fact-check` and `/fact-check?tab=factcheck|media|analysis|cases`. */
export function FactCheckPage({ activeId, data }: { activeId?: string; data: FactCheckPageData }) {
  const { tabs, cases, reports } = data;
  const active = tabs.find((t) => t.id === activeId)?.id ?? 'all';
  const show = (id: string) => active === 'all' || active === id;
  const [lead, ...rest] = data.checks;

  return (
    <div className="w-full bg-white">
      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-[1105px] px-5 pt-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-display text-4xl font-extrabold text-ink">ফ্যাক্ট বিশ্লেষণ</h1>
              <p className="mt-1.5 text-[15px] text-ink-muted">দাবি যাচাই, প্রমাণ উপস্থাপন, সূত্র উন্মুক্ত।</p>
            </div>
            <a href="#method" className="text-sm font-semibold text-brand underline-offset-4 hover:underline">
              আমাদের যাচাই পদ্ধতি
            </a>
          </div>
          <div className="mt-6 pb-6">
            <SubNav label="ফ্যাক্ট বিশ্লেষণ বিভাগ" tabs={tabs} activeId={active} variant="boxed" basePath={ROUTES.FACT_CHECK} />
          </div>
        </div>
      </div>

      {active === 'all' && data.investigation && (
        <div className="mx-auto max-w-[1105px] px-5 pt-10">
          <InvestigationHero investigation={data.investigation} />
        </div>
      )}

      {show('factcheck') && (
        <section aria-label="সর্বশেষ ফ্যাক্ট চেক" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
          <NewsroomHeading title="সর্বশেষ ফ্যাক্ট চেক" />
          <div id="method" className="mb-8 flex scroll-mt-24 flex-col gap-3 border-y border-line py-4 md:flex-row md:items-center md:gap-6">
            <span className="text-xs font-semibold text-ink-muted">যাচাইয়ের রায়:</span>
            <ul className="flex flex-wrap gap-2">
              {verdictOrder.map((v) => (
                <li key={v}>
                  <VerdictBadge verdict={v} />
                </li>
              ))}
            </ul>
          </div>
          {lead ? (
            <FactCheckCard check={lead} featured />
          ) : (
            <p className="py-10 text-center text-ink-muted">এখনো কোনো ফ্যাক্ট চেক প্রকাশিত হয়নি।</p>
          )}
          {rest.length > 0 && (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {rest.map((c) => (
                <FactCheckCard key={c.id} check={c} />
              ))}
            </div>
          )}
        </section>
      )}

      {show('media') && <MediaWatch reports={data.mediaReports} />}
      {show('analysis') && <AnalysisSection analysis={data.analysis} />}

      {show('cases') && (
        <>
          {cases.length > 0 && (
          <section aria-label="কেইস স্টাডিস" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
            <NewsroomHeading title="কেইস স্টাডিস" note="পদ্ধতি ও প্রমাণসহ পূর্ণ বিশ্লেষণ" />
            <div className="space-y-8">
              {cases.map((s) => (
                <CaseStudyCard key={s.id} study={s} />
              ))}
            </div>
          </section>
          )}

          {reports.length > 0 && (
          <section aria-label="অনুসন্ধানী প্রতিবেদন" className="border-t border-line bg-canvas py-14 md:py-16">
            <div className="mx-auto max-w-[1105px] px-5">
              <NewsroomHeading title="অনুসন্ধানী প্রতিবেদন" />
              <FactTeaserGrid boxed items={reports.map((r) => ({ ...r, label: 'অনুসন্ধান' }))} />
            </div>
          </section>
          )}
        </>
      )}
    </div>
  );
}
