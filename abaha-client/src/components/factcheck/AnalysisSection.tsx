import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';

import { KeyStats } from './KeyStats';
import { PlatformChart, VerdictTrendChart } from './FactCharts';
import { featuredAnalysis } from '@/data/factcheck';
import { href } from '@/constants/routes';
import { NewsroomHeading } from './NewsroomHeading';

/** `analysis: null` hides the featured piece (nothing published); undefined shows the shipped one. */
export function AnalysisSection({ analysis: given }: { analysis?: typeof featuredAnalysis | null }) {
  const analysis = given === undefined ? featuredAnalysis : given;
  const link = href.factCheck(analysis?.id ?? '');
  return (
    <>
      {analysis && <section aria-label="আলোচিত বিশ্লেষণ" className="bg-canvas py-14 md:py-16">
        <div className="mx-auto max-w-[1105px] px-5">
          <NewsroomHeading title="আলোচিত বিশ্লেষণ" note={analysis.date} />
          <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h3 className="font-display text-3xl font-bold leading-snug text-ink">
                <Link href={link} className="transition-colors duration-150 hover:text-brand">
                  {analysis.title}
                </Link>
              </h3>
              <p className="mt-4 text-[15px] leading-[1.8] text-ink-muted">{analysis.summary}</p>
              <figure className="mt-6 border-l-4 border-brand bg-white p-5">
                <blockquote className="text-[15px] leading-relaxed text-ink">“{analysis.expert.quote}”</blockquote>
                <figcaption className="mt-3 text-sm">
                  <span className="font-semibold text-ink">{analysis.expert.name}</span>
                  <span className="text-ink-muted"> · {analysis.expert.role}</span>
                </figcaption>
              </figure>
              <Link
                href={link}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
              >
                পূর্ণ বিশ্লেষণ পড়ুন <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <figure className="border border-line bg-white p-5">
              <figcaption className="mb-1">
                <span className="block font-semibold text-ink">মাসভিত্তিক যাচাইয়ের ফল</span>
                <span className="text-xs text-ink-muted">জুন–অক্টোবর ২০২৬, দাবির সংখ্যা</span>
              </figcaption>
              <VerdictTrendChart />
            </figure>
          </div>
        </div>
      </section>}

      <section aria-label="তথ্য ও পরিসংখ্যান" className="bg-brand py-14 md:py-16">
        <div className="mx-auto max-w-[1105px] px-5">
          <NewsroomHeading title="তথ্য ও পরিসংখ্যান" note="সূত্র: আবহ ফ্যাক্টচেক ডেস্ক" dark />
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
            <KeyStats />
            <figure>
              <figcaption className="mb-2 text-sm font-semibold text-white">কোন প্ল্যাটফর্মে কত ভুয়া তথ্য</figcaption>
              <PlatformChart />
            </figure>
          </div>
        </div>
      </section>
    </>
  );
}
