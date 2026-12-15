import { CalendarIcon, CameraIcon, ImagesIcon, MapPinIcon } from 'lucide-react';
import { Breadcrumb, type Crumb } from '@/components/news/Breadcrumb';
import { ShareButtons } from '@/components/news/ShareButtons';
import { PhotoHero } from './PhotoHero';
import { PhotoEssay } from './PhotoEssay';
import { PhotoSectionTitle } from './PhotoSectionTitle';
import { PhotoStoryGrid } from './PhotoStoryGrid';
import { toBengaliDigits } from '@/utils/bengali';
import { allPhotoStories, storyFrames } from '@/utils/photos';
import type { PhotoStory } from '@/data/photos';

type PhotoStoryDetailProps = {
  story: PhotoStory;
  crumbs: Crumb[];
  source: 'story' | 'weekly' | 'archive';
  /** Other stories to suggest (from the CMS); defaults to the shipped stories. */
  pool?: PhotoStory[];
};

function introText(story: PhotoStory, source: PhotoStoryDetailProps['source']): string {
  if (source === 'archive') return 'ছবিটি আবহ আর্কাইভ থেকে নেওয়া। মূল নেগেটিভ বা প্রিন্ট থেকে পুনরুদ্ধার ও ডিজিটাইজ করেছে আবহের আর্কাইভ দল।';
  if (source === 'weekly') return `সম্পাদকের বাছাইয়ে এই সপ্তাহের সেরা আলোকচিত্রগুলোর একটি। ছবিটি তুলেছেন ${story.photographer}।`;
  if (story.count > 1)
    return `${toBengaliDigits(story.count)}টি ছবির এই ফটোস্টোরিতে ${story.location}-এর মানুষের দিনযাপন ধরা পড়েছে ${story.photographer}-এর ক্যামেরায়। যেকোনো ছবিতে ক্লিক করে বড় করে দেখুন।`;
  return `ছবিটি তুলেছেন ${story.photographer}। পূর্ণ আকারে দেখতে ছবিতে ক্লিক করুন।`;
}

/** `/photo/[id]` for photo stories, weekly picks and archive frames. */
export function PhotoStoryDetail({ story, crumbs, source, pool = allPhotoStories }: PhotoStoryDetailProps) {
  const frames = storyFrames(story);
  const byPhotographer = pool.filter((s) => s.photographer === story.photographer && s.id !== story.id).slice(0, 3);
  const shown = new Set([story.id, ...byPhotographer.map((s) => s.id)]);
  const more = pool.filter((s) => !shown.has(s.id)).slice(0, 3);

  const facts = [
    { Icon: CameraIcon, label: 'আলোকচিত্রী', value: story.photographer },
    { Icon: MapPinIcon, label: 'স্থান', value: story.location },
    { Icon: CalendarIcon, label: 'প্রকাশ', value: story.date },
    ...(story.count > 1 ? [{ Icon: ImagesIcon, label: 'ছবি', value: `${toBengaliDigits(story.count)}টি` }] : []),
  ];

  return (
    <div className="w-full bg-white">
      <PhotoHero story={story} asLink={false} />

      <div className="border-b border-line">
        <div className="mx-auto max-w-[1105px] px-5 py-4">
          <Breadcrumb items={crumbs} />
        </div>
      </div>

      <section aria-label="ফটোস্টোরি পরিচিতি" className="mx-auto grid max-w-[1105px] gap-10 px-5 py-12 md:py-16 lg:grid-cols-[1fr_300px]">
        <div className="max-w-[680px]">
          <p className="font-display text-2xl font-bold leading-[1.6] text-ink md:text-[28px]">{story.description}</p>
          <p className="mt-5 text-[17px] leading-[1.9] text-ink-muted">{introText(story, source)}</p>
        </div>
        <aside className="self-start border-t-2 border-ink pt-4">
          <dl className="space-y-4">
            {facts.map(({ Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-ink-muted">{label}</dt>
                  <dd className="text-sm font-semibold text-ink">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <div className="mt-6 border-t border-line pt-5">
            <ShareButtons title={story.title} />
          </div>
        </aside>
      </section>

      <section aria-label="ছবিগুলো" className="mx-auto max-w-[1105px] px-5 pb-16 md:pb-20">
        <PhotoEssay frames={frames} photographer={story.photographer} location={story.location} />
      </section>

      {byPhotographer.length > 0 && (
        <section aria-label="আলোকচিত্রীর আরও কাজ" className="bg-paper py-14 md:py-20">
          <div className="mx-auto max-w-[1105px] px-5">
            <PhotoSectionTitle title={`${story.photographer}-এর আরও কাজ`} />
            <PhotoStoryGrid stories={byPhotographer} />
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section aria-label="আরও ফটোস্টোরি" className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
          <PhotoSectionTitle title="আরও ফটোস্টোরি" note="ছবিতে দেখা গল্প" />
          <PhotoStoryGrid stories={more} />
        </section>
      )}
    </div>
  );
}
