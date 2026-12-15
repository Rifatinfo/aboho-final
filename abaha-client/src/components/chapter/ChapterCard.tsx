import Link from 'next/link';
import { ArrowUpRightIcon } from 'lucide-react';

import { href } from '@/constants/routes';
import { formatRange } from '@/utils/chapter';
import type { Chapter } from '@/data/chapters';
import { ChapterStatusTag } from './ChapterStatusTag';

type ChapterCardProps = { chapter: Chapter; today: string; size?: 'large' | 'medium' | 'small' };

export function ChapterCard({ chapter, today, size = 'small' }: ChapterCardProps) {
  const link = href.chapter(chapter.id);

  if (size === 'small') {
    return (
      <Link href={link} className="group flex h-full flex-col">
        <div className="relative overflow-hidden">
          <img
            src={chapter.cover}
            alt=""
            loading="lazy"
            className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1" style={{ backgroundColor: chapter.theme.accent }} />
        </div>
        <span className="mt-3 text-xs font-semibold text-brand">{chapter.subcategory}</span>
        <h3 className="mt-1 font-display text-lg font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
          {chapter.title}
        </h3>
        <span className="mt-auto pt-2 text-xs text-ink-faint">{formatRange(chapter)}</span>
      </Link>
    );
  }

  const large = size === 'large';
  return (
    <Link
      href={link}
      className={`group relative flex h-full overflow-hidden ${large ? 'min-h-[420px] md:min-h-[560px]' : 'min-h-[270px]'}`}
      style={{ backgroundColor: chapter.theme.bg }}
    >
      <img
        src={chapter.cover}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: `linear-gradient(to top, ${chapter.theme.bg} 5%, ${chapter.theme.bg}aa 45%, transparent 90%)` }}
      />
      <div className={`relative mt-auto w-full ${large ? 'p-6 md:p-8' : 'p-5'}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2 py-0.5 text-[11px] font-bold text-ink" style={{ backgroundColor: chapter.theme.accent }}>
            {chapter.subcategory}
          </span>
          <ChapterStatusTag chapter={chapter} today={today} />
        </div>
        <h3 className={`mt-3 font-display font-black leading-tight text-white ${large ? 'text-3xl md:text-[40px]' : 'text-xl'}`}>
          {chapter.title}
        </h3>
        {large && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/80">{chapter.intro}</p>}
        <div className="mt-4 flex items-center justify-between gap-4 text-xs text-white/75">
          <span>{formatRange(chapter)}</span>
          <span className="flex items-center gap-1 font-semibold text-white">
            চ্যাপ্টার দেখুন
            <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
