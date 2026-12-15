import type React from 'react';
import Link from 'next/link';
import { CalendarIcon, ClockIcon, EyeIcon } from 'lucide-react';
import { Breadcrumb, type Crumb } from '@/components/news/Breadcrumb';
import { ShareButtons } from '@/components/news/ShareButtons';
import { VideoPlayer } from './VideoPlayer';
import { VideoThumb } from './VideoThumb';
import { VideoGrid } from './VideoGrid';
import { VideoSectionHeader } from './VideoSectionHeader';
import { PopularVideos } from './PopularVideos';
import { isLive, videoHref } from '@/utils/videos';
import { LiveViews } from '@/components/cms/LiveViews';
import type { PlayableVideo, Video } from '@/types/video';

type VideoDetailProps = {
  video: PlayableVideo;
  crumbs: Crumb[];
  /** Where the category label links (the filtered listing). */
  categoryHref: string;
  upNext: PlayableVideo[];
  /** One-line description of the category / series this video belongs to. */
  about?: string;
  /** Extra rows for the "ভিডিও তথ্য" box, e.g. the speaker of a video opinion. */
  facts?: { label: string; value: React.ReactNode }[];
  more: { title: string; viewAllHref?: string; videos: PlayableVideo[] };
  popular?: Video[];
};

/**
 * Shared detail layout for `/video/[id]` and `/opinion/video/[id]`:
 * a dark player band (matching the listing's hero), then the white story area.
 */
export function VideoDetail({ video, crumbs, categoryHref, upNext, about, facts = [], more, popular }: VideoDetailProps) {
  const live = isLive(video);
  const info = [
    { label: 'বিভাগ', value: video.category },
    ...facts,
    { label: 'দৈর্ঘ্য', value: live ? 'সরাসরি সম্প্রচার' : video.duration },
    { label: 'প্রকাশ', value: video.date },
    { label: 'দেখা হয়েছে', value: <><LiveViews slug={video.id} initial={video.views} /> বার</> },
  ];

  return (
    <div className="w-full bg-white">
      <section aria-label="ভিডিও প্লেয়ার" className="bg-brand">
        <div className="mx-auto max-w-[1105px] px-5 pb-10 pt-6 md:pb-12">
          <Breadcrumb items={crumbs} dark />
          <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_320px]">
            <VideoPlayer video={video} />

            {upNext.length > 0 && (
              <aside aria-label="পরবর্তী ভিডিও" className="flex flex-col">
                <h2 className="mb-3 text-xs font-semibold tracking-wide text-white/50">পরবর্তী ভিডিও</h2>
                <ol className="flex flex-col gap-4">
                  {upNext.map((v) => (
                    <li key={v.id}>
                      <Link href={videoHref(v)} className="group grid grid-cols-[136px_1fr] gap-3">
                        <VideoThumb video={v} showCategory={false} className="aspect-video w-full" />
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold text-brand-accent">{v.category}</span>
                          <h3 className="mt-0.5 line-clamp-3 text-sm font-semibold leading-snug text-white transition-colors duration-150 group-hover:text-brand-accent">
                            {v.title}
                          </h3>
                          <span className="mt-1 block text-[11px] text-white/50">{v.time}</span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ol>
              </aside>
            )}
          </div>
        </div>
      </section>

      <article className="mx-auto grid max-w-[1105px] gap-10 px-5 py-10 md:py-12 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Link href={categoryHref} className="font-semibold text-brand transition-colors duration-150 hover:text-brand-dark">
              {video.category}
            </Link>
            {(video.badge || live) && (
              <span className={`px-2 py-0.5 text-[11px] font-bold text-white ${live ? 'bg-live' : 'bg-brand'}`}>
                {live ? 'লাইভ' : video.badge}
              </span>
            )}
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.2] text-ink md:text-[40px]">{video.title}</h1>

          <div className="mt-5 flex flex-col gap-4 border-y border-line py-4 md:flex-row md:items-center md:justify-between">
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-muted">
              <span className="flex items-center gap-1.5">
                <EyeIcon className="h-4 w-4 text-brand" /> <LiveViews slug={video.id} initial={video.views} /> বার দেখা
              </span>
              <span className="flex items-center gap-1.5">
                <ClockIcon className="h-4 w-4 text-brand" /> {live ? 'সরাসরি' : video.duration}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-4 w-4 text-brand" /> {video.date}
              </span>
            </p>
            <ShareButtons title={video.title} />
          </div>

          <p className="mt-6 max-w-[680px] text-lg leading-[1.85] text-ink">{video.description}</p>
          {about && <p className="mt-4 max-w-[680px] text-[15px] leading-[1.85] text-ink-muted">{about}</p>}
        </div>

        <aside aria-label="ভিডিও তথ্য" className="self-start border border-line">
          <h2 className="border-b border-line bg-canvas px-5 py-3 font-display text-lg font-bold text-ink">ভিডিও তথ্য</h2>
          <dl className="divide-y divide-line px-5">
            {info.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                <dt className="text-ink-muted">{row.label}</dt>
                <dd className="text-right font-semibold text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </article>

      {more.videos.length > 0 && (
        <section aria-label={more.title} className="border-t border-line bg-canvas py-12 md:py-16">
          <div className="mx-auto max-w-[1105px] px-5">
            <VideoSectionHeader title={more.title} viewAllHref={more.viewAllHref} />
            <VideoGrid videos={more.videos} />
          </div>
        </section>
      )}

      {popular && popular.length > 0 && <PopularVideos videos={popular} />}
    </div>
  );
}
