import Link from 'next/link';

import { videoHref } from '@/utils/videos';
import type { Video } from '@/types/video';
import { VideoSectionHeader } from './VideoSectionHeader';
import { VideoThumb } from './VideoThumb';
import { VideoMeta } from './VideoMeta';

type PopularVideosProps = { videos: Video[]; title?: string; blurb?: string };

export function PopularVideos({ videos, title = 'জনপ্রিয় ভিডিও', blurb = 'এই সপ্তাহে সবচেয়ে বেশি দেখা' }: PopularVideosProps) {
  const [top, ...rest] = videos;
  if (!top) return null;

  return (
    <section aria-label={title} className="w-full bg-brand py-12 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <VideoSectionHeader title={title} blurb={blurb} dark />
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
          <Link href={videoHref(top)} className="group relative block">
            <VideoThumb video={top} size="lg" />
            <div className="mt-4">
              <span className="text-xs font-semibold text-brand-accent">{top.category}</span>
              <h3 className="mt-1 text-xl font-semibold leading-snug text-white transition-colors duration-150 group-hover:text-brand-accent md:text-2xl">
                {top.title}
              </h3>
              <div className="mt-2">
                <VideoMeta video={top} dark />
              </div>
            </div>
          </Link>

          <ol className="divide-y divide-white/20">
            {rest.map((v) => (
              <li key={v.id} className="py-4 first:pt-0 last:pb-0">
                <Link href={videoHref(v)} className="group grid grid-cols-[128px_1fr] items-center gap-4 md:grid-cols-[160px_1fr]">
                  <VideoThumb video={v} showCategory={false} className="aspect-video w-full" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-brand-accent">{v.category}</span>
                    <h3 className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug text-white transition-colors duration-150 group-hover:text-brand-accent">
                      {v.title}
                    </h3>
                    <div className="mt-1">
                      <VideoMeta video={v} dark />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
