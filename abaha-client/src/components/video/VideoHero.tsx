import Link from 'next/link';
import { CalendarIcon, ClockIcon, EyeIcon } from 'lucide-react';
import { PlayBadge } from '@/components/home/PlayBadge';

import { formatViews, isLive, videoHref } from '@/utils/videos';
import type { Video } from '@/types/video';
import { VideoThumb } from './VideoThumb';

type VideoHeroProps = { featured: Video; side: Video[] };

export function VideoHero({ featured, side }: VideoHeroProps) {
  const live = isLive(featured);

  return (
    <section aria-label="ফিচার্ড ভিডিও" className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Link href={videoHref(featured)} className="group relative block aspect-[4/5] overflow-hidden bg-night-soft sm:aspect-video">
        <img
          src={featured.image}
          alt=""
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/0" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />

        {(featured.badge || live) && (
          <span
            className={`absolute left-4 top-4 flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-white md:left-6 md:top-6 ${
              live ? 'bg-live' : 'bg-brand'
            }`}
          >
            {live && <span className="h-1.5 w-1.5 theme-light animate-pulse rounded-full bg-white" />}
            {live ? 'লাইভ' : 'ফিচার্ড'}
          </span>
        )}

        <span className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 sm:top-1/2">
          <PlayBadge size="lg" />
        </span>

        <div className="absolute inset-x-0 bottom-0 p-5 md:p-8">
          <span className="text-sm font-semibold text-brand-accent">{featured.category}</span>
          <h2 className="mt-2 max-w-3xl font-display text-2xl font-bold leading-tight text-white md:text-4xl">
            {featured.title}
          </h2>
          <p className="mt-3 hidden max-w-2xl text-base leading-relaxed text-white/75 md:block">{featured.description}</p>
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/70 md:text-sm">
            <span className="flex items-center gap-1.5">
              <ClockIcon className="h-4 w-4" /> {featured.duration}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="h-4 w-4" /> {featured.date}
            </span>
            <span className="flex items-center gap-1.5">
              <EyeIcon className="h-4 w-4" /> {formatViews(featured.views)} বার দেখা
            </span>
          </p>
        </div>
      </Link>

      {side.length > 0 && (
        <div className="flex flex-col">
          <h3 className="mb-3 text-xs font-semibold tracking-wide text-white/50">পরবর্তী ফিচার্ড</h3>
          <ul className="flex flex-1 flex-col gap-4 sm:grid sm:grid-cols-3 sm:gap-4 lg:flex lg:flex-col lg:justify-between">
            {side.map((v) => (
              <li key={v.id}>
                <Link href={videoHref(v)} className="group flex gap-3 sm:flex-col lg:flex-row">
                  <VideoThumb video={v} showCategory={false} className="aspect-video w-36 shrink-0 sm:w-full lg:w-36" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-brand-accent">{v.category}</span>
                    <h4 className="mt-0.5 line-clamp-3 text-sm font-semibold leading-snug text-white transition-colors duration-150 group-hover:text-brand-accent">
                      {v.title}
                    </h4>
                    <span className="mt-1 block text-[11px] text-white/50">{v.time}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
