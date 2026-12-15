import Link from 'next/link';
import { ArrowRightIcon, CalendarIcon } from 'lucide-react';

import { chapterCollections } from '@/data/chapters';
import { href } from '@/constants/routes';
import { formatRange } from '@/utils/chapter';
import type { Chapter } from '@/data/chapters';
import { ChapterStatusTag } from './ChapterStatusTag';

type ChapterHeroProps = { chapter: Chapter; today: string; asLink?: boolean; as?: 'h1' | 'h2' };

export function ChapterHero({ chapter, today, asLink = true, as: Heading = 'h1' }: ChapterHeroProps) {
  const collection = chapterCollections.find((c) => c.id === chapter.collection)?.label;
  return (
    <section
      aria-label={chapter.title}
      className="relative flex min-h-[560px] w-full items-end overflow-hidden md:min-h-[680px]"
      style={{ backgroundColor: chapter.theme.bg }}
    >
      <img src={chapter.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: `linear-gradient(to top, ${chapter.theme.bg} 8%, ${chapter.theme.bg}cc 40%, transparent 85%)` }}
      />
      <div className="relative mx-auto w-full max-w-[1105px] px-5 pb-12 md:pb-16">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-2 py-0.5 text-[11px] font-bold text-ink" style={{ backgroundColor: chapter.theme.accent }}>
            {chapter.subcategory}
          </span>
          {collection && <span className="text-xs text-white/70">{collection}</span>}
          <ChapterStatusTag chapter={chapter} today={today} />
        </div>
        <Heading className="mt-4 max-w-4xl font-display text-4xl font-black leading-[1.12] text-white md:text-[64px]">
          {chapter.title}
        </Heading>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 md:text-lg">{chapter.intro}</p>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          {asLink && (
            <Link
              href={href.chapter(chapter.id)}
              className="inline-flex items-center gap-2 bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-white/85"
            >
              চ্যাপ্টারটি দেখুন <ArrowRightIcon className="h-4 w-4" />
            </Link>
          )}
          <span className="flex items-center gap-2 text-sm text-white/75">
            <CalendarIcon className="h-4 w-4" /> {formatRange(chapter)}
          </span>
        </div>
      </div>
    </section>
  );
}
