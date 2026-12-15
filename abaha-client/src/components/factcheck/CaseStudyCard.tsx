import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { CaseStudyFields } from './CaseStudyFields';
import { href } from '@/constants/routes';
import type { CaseStudy } from '@/data/factcheck';

export function CaseStudyCard({ study }: { study: CaseStudy }) {
  const link = href.factCheck(study.id);
  return (
    <article className="grid border border-line bg-white lg:grid-cols-[320px_1fr]">
      <Link href={link} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden">
        <img src={study.cover} alt="" className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto" />
      </Link>
      <div className="p-6 md:p-8">
        <p className="text-xs font-semibold text-brand">কেইস স্টাডি · {study.date}</p>
        <h3 className="mt-2 font-display text-2xl font-bold leading-snug text-ink md:text-[28px]">
          <Link href={link} className="transition-colors duration-150 hover:text-brand">
            {study.title}
          </Link>
        </h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{study.context}</p>

        <div className="mt-6 border-t border-line pt-5">
          <CaseStudyFields study={study} />
        </div>

        <p className="mt-6 border-l-4 border-brand bg-brand/5 px-4 py-3 text-sm text-ink">
          <span className="font-bold text-brand">উপসংহার: </span>
          {study.conclusion}
        </p>
        <Link
          href={link}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
        >
          পূর্ণ কেইস স্টাডি পড়ুন <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
