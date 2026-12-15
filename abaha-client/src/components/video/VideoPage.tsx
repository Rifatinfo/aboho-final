import { VideoCategoryNav } from './VideoCategoryNav';
import { VideoHero } from './VideoHero';
import { VideoGrid } from './VideoGrid';
import { VideoSectionHeader } from './VideoSectionHeader';
import { CategoryShelf } from './CategoryShelf';
import { PopularVideos } from './PopularVideos';
import { videoTabs, videos } from '@/data/videos';
import { byCategory, mostWatched } from '@/utils/videos';
import { toBengaliDigits } from '@/utils/bengali';
import type { Video, VideoTab } from '@/types/video';

/** The /video route composed by the CMS (sections already filled for the category). */
export interface VideoPageData {
  tabs: VideoTab[];
  total: number;
  featured?: Video;
  side: Video[];
  trending: Video[];
  /** Shelf items by category id (feature, filler, …). */
  shelves: Record<string, Video[]>;
  popular: Video[];
  fresh: Video[];
  categoryAll: Video[];
}

type ShelfConfig = { id: string; tone: 'white' | 'canvas' | 'dark'; reverse?: boolean };

const shelvesBeforePopular: ShelfConfig[] = [
  { id: 'feature', tone: 'white' },
  { id: 'filler', tone: 'canvas', reverse: true },
  { id: 'kothon', tone: 'white' },
];
const shelvesAfterPopular: ShelfConfig[] = [
  { id: 'explainer', tone: 'white', reverse: true },
  { id: 'microdoc', tone: 'dark' },
  { id: 'story', tone: 'white', reverse: true },
  { id: 'interview', tone: 'canvas' },
];

function Shelf({ id, tone, reverse, data }: ShelfConfig & { data?: VideoPageData }) {
  const tab = (data?.tabs ?? videoTabs).find((t) => t.id === id);
  if (!tab?.category) return null;
  const list = data ? (data.shelves[id] ?? []) : byCategory(videos, tab.category);
  if (list.length === 0) return null;
  return <CategoryShelf tab={tab} videos={list} tone={tone} reverse={reverse} />;
}

/** `/video` and `/video?cat=<id>`. `activeId` comes from the URL, so every category is a shareable page. */
export function VideoPage({ activeId, data }: { activeId?: string; data?: VideoPageData }) {
  const tabs = data?.tabs ?? videoTabs;
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const isAll = !active.category;

  // Without CMS data the lists are picked from the shipped videos (the original behaviour).
  const pool = data ? data.categoryAll : active.category ? byCategory(videos, active.category) : videos;
  const featured = data ? data.featured : isAll ? videos.find((v) => v.badge === 'ফিচার্ড') ?? videos[0] : pool[0];
  const side = data ? data.side : pool.filter((v) => v.id !== featured?.id).slice(0, 3);
  const trending = data ? data.trending : videos.filter((v) => v.trending && v.id !== featured?.id).slice(0, 8);
  const fresh = data ? data.fresh : videos.filter((v) => !v.trending).slice(0, 8);
  const count = data ? (isAll ? data.total : pool.length) : pool.length;

  return (
    <div className="w-full bg-white">
      <div className="bg-brand text-white">
        <div className="mx-auto max-w-[1105px] px-5 pb-12 pt-8 md:pb-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold md:text-4xl">
                <span aria-hidden="true" className="text-base text-brand-accent">▶</span>
                {isAll ? 'ভিডিও' : active.label}
              </h1>
              <p className="mt-1.5 text-sm text-white/60">
                {active.blurb ?? 'গল্প বলার নতুন ভাষা — প্রামাণ্যচিত্র, ব্যাখ্যা আর আলাপ, এক জায়গায়।'}
              </p>
            </div>
            <span className="shrink-0 text-sm text-white/50">{toBengaliDigits(count)}টি ভিডিও</span>
          </div>

          <div className="mt-6 border-b border-white/20 pb-4">
            <VideoCategoryNav tabs={tabs} activeId={active.id} />
          </div>

          <div className="mt-8">
            {featured ? (
              <VideoHero featured={featured} side={side} />
            ) : (
              <p className="py-20 text-center text-white/60">এই বিভাগে এখনো কোনো ভিডিও প্রকাশিত হয়নি।</p>
            )}
          </div>
        </div>

        {isAll && trending.length > 0 && (
          <section aria-label="এখন আলোচনায়" className="border-t border-white/20 bg-brand">
            <div className="mx-auto max-w-[1105px] px-5 py-12 md:py-14">
              <VideoSectionHeader title="এখন আলোচনায়" blurb="এই মুহূর্তে সবাই যা দেখছেন" dark />
              <VideoGrid videos={trending} dark scrollOnMobile />
            </div>
          </section>
        )}
      </div>

      {isAll ? (
        <>
          {shelvesBeforePopular.map((cfg) => (
            <Shelf key={cfg.id} {...cfg} data={data} />
          ))}
          {(data ? data.popular : mostWatched(videos, 5)).length > 0 && <PopularVideos videos={data ? data.popular : mostWatched(videos, 5)} />}
          {shelvesAfterPopular.map((cfg) => (
            <Shelf key={cfg.id} {...cfg} data={data} />
          ))}
          <section aria-label="নতুন প্রকাশিত" className="w-full bg-white py-12 md:py-16">
            <div className="mx-auto max-w-[1105px] px-5">
              <VideoSectionHeader title="নতুন প্রকাশিত" blurb="সদ্য আপলোড হওয়া ভিডিও" />
              <VideoGrid videos={fresh} />
            </div>
          </section>
        </>
      ) : (
        pool.length > 1 && (
          <section aria-label={`সব ${active.label}`} className="w-full bg-white py-12 md:py-16">
            <div className="mx-auto max-w-[1105px] px-5">
              <VideoSectionHeader title={`সব ${active.label}`} />
              <VideoGrid videos={pool} showDescription />
            </div>
          </section>
        )
      )}
    </div>
  );
}
