import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { OpinionByline } from './OpinionByline';
import { href } from '@/constants/routes';
import type { Opinion } from '@/data/opinion';

export function OpinionHero({ opinion }: { opinion: Opinion }) {
  const link = href.opinion(opinion.id);
  return (
    <section aria-label="প্রধান মতামত" className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="flex flex-col justify-center">
        <span className="text-sm font-semibold text-brand">বিশেষ মতামত</span>
        <h2 className="mt-3 font-display text-4xl font-extrabold leading-[1.15] text-ink md:text-[54px]">
          <Link href={link} className="transition-colors duration-150 hover:text-brand">
            {opinion.title}
          </Link>
        </h2>
        <p className="mt-5 text-lg leading-[1.8] text-ink-muted">{opinion.excerpt}</p>
        <div className="mt-7 border-t border-ink/15 pt-5">
          <OpinionByline opinion={opinion} showDesignation size="md" />
        </div>
        <Link
          href={link}
          className="mt-7 inline-flex w-fit items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand"
        >
          নিবন্ধটি পড়ুন <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
      {opinion.image && (
        <figure>
          <Link href={link} tabIndex={-1} aria-hidden="true" className="block overflow-hidden">
            <img src={opinion.image} alt="" className="aspect-[4/5] w-full object-cover transition-transform duration-300 ease-out hover:scale-[1.02]" />
          </Link>
          <figcaption className="mt-2 text-xs text-ink-faint">জাতীয় সংসদ ভবন। ছবি: আবহ</figcaption>
        </figure>
      )}
    </section>
  );
}
