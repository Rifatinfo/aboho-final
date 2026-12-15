import Link from 'next/link';
import { ImagesIcon } from 'lucide-react';
import { PlayBadge } from '@/components/home/PlayBadge';
import { Breadcrumb } from '@/components/news/Breadcrumb';
import { ShareButtons } from '@/components/news/ShareButtons';
import { StoryCard } from '@/components/news/StoryCard';
import { VideoCard } from '@/components/video/VideoCard';
import { ChapterHero } from './ChapterHero';
import { ChapterTimeline } from './ChapterTimeline';
import { ChapterCard } from './ChapterCard';
import { chapterCollections, chapters as shippedChapters, type Chapter } from '@/data/chapters';
import { articles as shippedArticles } from '@/data/articles';
import { photoStories as shippedPhotoStories, type PhotoStory } from '@/data/photos';
import { videos as shippedVideos } from '@/data/videos';
import { videoOpinions as shippedVideoOpinions, type VideoOpinion } from '@/data/opinion';
import { investigativeReports as shippedReports, type InvestigativeReport } from '@/data/factcheck';
import type { Article } from '@/types/article';
import type { Video } from '@/types/video';
import { href, ROUTES } from '@/constants/routes';
import { toBengaliDigits } from '@/utils/bengali';

/** Related items from across the site (from the CMS); without it the shipped items are shown. */
export interface ChapterRelated {
  chapters: Chapter[];
  articles: Article[];
  photoStories: PhotoStory[];
  videos: Video[];
  videoOpinions: VideoOpinion[];
  reports: InvestigativeReport[];
}

/** `/special/[id]`. Themed with the chapter's own colors; `today` ("YYYY-MM-DD") drives the status tag. */
export function ChapterDetail({ chapter, today, related }: { chapter: Chapter; today: string; related?: ChapterRelated }) {
  const { chapters, articles, photoStories, videos, videoOpinions, reports: investigativeReports } = related ?? {
    chapters: shippedChapters,
    articles: shippedArticles,
    photoStories: shippedPhotoStories,
    videos: shippedVideos,
    videoOpinions: shippedVideoOpinions,
    reports: shippedReports,
  };
  const { bg, accent } = chapter.theme;
  const collection = chapterCollections.find((c) => c.id === chapter.collection);
  const more = chapters.filter((c) => c.id !== chapter.id && c.collection === chapter.collection).slice(0, 3);

  return (
    <div className="w-full bg-white">
      <ChapterHero chapter={chapter} today={today} asLink={false} />

      <div className="border-b border-line">
        <div className="mx-auto flex max-w-[1105px] flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <Breadcrumb
            items={[
              { label: 'প্রচ্ছদ', to: '/' },
              { label: 'বিশেষ চ্যাপ্টার', to: ROUTES.SPECIAL },
              { label: collection?.label ?? chapter.subcategory },
            ]}
          />
          <ShareButtons title={chapter.title} />
        </div>
      </div>

      <section aria-label="ভূমিকা" className="mx-auto grid max-w-[1105px] gap-12 px-5 py-14 md:py-20 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="text-sm font-semibold" style={{ color: bg }}>সম্পাদকের ভূমিকা</p>
          <p className="mt-4 font-display text-2xl font-bold leading-[1.6] text-ink md:text-[28px]">{chapter.intro}</p>
          <p className="mt-6 text-[17px] leading-[1.9] text-ink-muted">
            এই চ্যাপ্টারে আবহের প্রতিবেদক, আলোকচিত্রী ও গবেষকেরা একসঙ্গে কাজ করেছেন। প্রতিবেদন, ফটোস্টোরি, ভিডিও, সাক্ষাৎকার আর তথ্যচিত্রে
            বিষয়টিকে দেখা হয়েছে নানা দিক থেকে — ইতিহাসের প্রেক্ষাপট থেকে আজকের বাস্তবতা পর্যন্ত।
          </p>
        </div>
        {chapter.timeline.length > 0 && (
          <div>
            <h2 className="mb-6 font-display text-2xl font-black text-ink">সময়রেখা</h2>
            <ChapterTimeline chapter={chapter} />
          </div>
        )}
      </section>

      {chapter.stats.length > 0 && (
        <section aria-label="সংখ্যায় চ্যাপ্টার" className="py-14 md:py-16" style={{ backgroundColor: bg }}>
          <div className="mx-auto max-w-[1105px] px-5">
            <h2 className="font-display text-2xl font-black text-white">সংখ্যায় চ্যাপ্টার</h2>
            <dl className="mt-8 grid gap-8 sm:grid-cols-3">
              {chapter.stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse border-t-4 pt-4" style={{ borderColor: accent }}>
                  <dt className="mt-2 text-sm text-white/75">{s.label}</dt>
                  <dd className="font-display text-5xl font-black text-white">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      <section aria-label="সম্পর্কিত সংবাদ" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
        <BlockHeading title="সম্পর্কিত সংবাদ" color={bg} />
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4 md:gap-6">
          {articles.slice(0, 4).map((a) => (
            <StoryCard key={a.id} to={href.news(a.id)} category={a.category} title={a.title} image={a.image} time={a.time} />
          ))}
        </div>
      </section>

      <section aria-label="ফটোস্টোরি" className="bg-paper py-14 md:py-16">
        <div className="mx-auto max-w-[1105px] px-5">
          <BlockHeading title="ফটোস্টোরি" color={bg} />
          <div className="grid gap-3 md:h-[380px] md:grid-cols-[2fr_1fr_1fr]">
            {photoStories.slice(0, 3).map((p) => (
              <Link key={p.id} href={href.photo(p.id)} className="group relative block h-full overflow-hidden">
                <img
                  src={p.image}
                  alt={p.title}
                  loading="lazy"
                  className="aspect-[4/3] h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] md:aspect-auto"
                />
                <div className="absolute inset-x-0 bottom-0 bg-black/60 px-4 py-3 text-white">
                  <p className="text-sm font-semibold">{p.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/70">
                    <ImagesIcon className="h-3 w-3" /> {toBengaliDigits(p.count)}টি ছবি · {p.photographer}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="ভিডিও ও সাক্ষাৎকার" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <BlockHeading title="ভিডিও" color={bg} />
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
              {videos.slice(0, 2).map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          </div>
          <div>
            <BlockHeading title="সাক্ষাৎকার" color={bg} />
            <ul className="divide-y divide-line">
              {videoOpinions.slice(0, 3).map((v) => (
                <li key={v.id} className="py-4 first:pt-0">
                  <Link href={href.opinionVideo(v.id)} className="group grid grid-cols-[96px_1fr] gap-4">
                    <div className="relative aspect-square overflow-hidden">
                      <img src={v.image} alt="" className="h-full w-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <PlayBadge />
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: bg }}>{v.speaker}</p>
                      <h3 className="mt-1 text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">{v.title}</h3>
                      <p className="mt-1 text-xs text-ink-faint">{v.duration}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-label="সম্পর্কিত অনুসন্ধান" className="border-t border-line bg-canvas py-14 md:py-16">
        <div className="mx-auto max-w-[1105px] px-5">
          <BlockHeading title="সম্পর্কিত অনুসন্ধান" color={bg} />
          <ul className="grid gap-6 md:grid-cols-3">
            {investigativeReports.map((r) => (
              <li key={r.id}>
                <Link href={href.factCheck(r.id)} className="group flex h-full gap-4 bg-white p-4">
                  <img src={r.image} alt="" className="h-20 w-24 shrink-0 object-cover" />
                  <div className="flex flex-col">
                    <h3 className="text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">{r.title}</h3>
                    <span className="mt-auto pt-2 text-xs text-ink-faint">{r.date}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {more.length > 0 && (
        <section aria-label="আরও চ্যাপ্টার" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
          <BlockHeading title="একই সংগ্রহের আরও চ্যাপ্টার" color={bg} />
          <ul className="grid gap-5 md:grid-cols-3">
            {more.map((c) => (
              <li key={c.id}>
                <ChapterCard chapter={c} today={today} size="medium" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BlockHeading({ title, color }: { title: string; color: string }) {
  return (
    <h2 className="mb-6 flex items-center gap-3 font-display text-2xl font-black text-ink">
      <span aria-hidden="true" className="h-2 w-8" style={{ backgroundColor: color }} />
      {title}
    </h2>
  );
}
