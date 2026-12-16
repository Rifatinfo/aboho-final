import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import type { featuredAnalysis } from '@/data/factcheck';
import { href } from '@/constants/routes';
import { NewsroomHeading } from './NewsroomHeading';

/** The featured analysis from the CMS; `null` (nothing published) hides the section. */
export function AnalysisSection({ analysis }: { analysis: typeof featuredAnalysis | null }) {
  if (!analysis) return null;
  const link = href.factCheck(analysis.id);
  const { expert } = analysis;
  return (
      <section aria-label="আলোচিত বিশ্লেষণ" className="bg-canvas py-14 md:py-16">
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
              {expert.quote && (
                <figure className="mt-6 border-l-4 border-brand bg-white p-5">
                  <blockquote className="text-[15px] leading-relaxed text-ink">“{expert.quote}”</blockquote>
                  <figcaption className="mt-3 text-sm">
                    <span className="font-semibold text-ink">{expert.name}</span>
                    {expert.role && <span className="text-ink-muted"> · {expert.role}</span>}
                  </figcaption>
                </figure>
              )}
              <Link
                href={link}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
              >
                পূর্ণ বিশ্লেষণ পড়ুন <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            {analysis.image && (
              <Link href={link} tabIndex={-1} aria-hidden="true" className="block overflow-hidden border border-line bg-white">
                <img src={analysis.image} alt="" className="aspect-[16/10] h-full w-full object-cover" />
              </Link>
            )}
          </div>
        </div>
      </section>
  );
}
