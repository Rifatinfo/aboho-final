import Link from 'next/link';
import { ArrowRightIcon, CameraIcon, MapPinIcon } from 'lucide-react';

import { PhotoStoryGrid } from './PhotoStoryGrid';
import { PagePagination } from '@/components/shared/PagePagination';
import { photoArchive, photoOfTheDay, photoStories, specialPhotoStory, weeklyBest, type ArchivePhoto, type PhotoStory } from '@/data/photos';
import { href, ROUTES } from '@/constants/routes';
import { toBengaliDigits } from '@/utils/bengali';
import { PhotoSectionTitle } from './PhotoSectionTitle';

/** Two full rows of three on desktop. */
export const STORIES_PER_PAGE = 6;

/** The photography sections' content from the CMS (each section filled by the editors). */
export interface PhotoSectionsData {
  stories: PhotoStory[];
  photoOfTheDay?: PhotoStory;
  weekly: PhotoStory[];
  special?: PhotoStory;
  archive: ArchivePhoto[];
}

type PhotographySectionsProps = {
  /** 1-based page of "ছবিতে দেখা গল্প"; out-of-range values are clamped. */
  page?: number;
  /** Active listing tab, kept in the page links so paging doesn't reset the filter. */
  tab?: string;
  /** Without it, the shipped photo stories are shown. */
  data?: PhotoSectionsData;
};

function storiesHref(tab: string, page: number): string {
  const q = new URLSearchParams();
  if (tab !== 'all') q.set('tab', tab);
  if (page > 1) q.set('page', String(page));
  const query = q.toString();
  return `${ROUTES.PHOTO}${query ? `?${query}` : ''}#stories`;
}

export function PhotographySections({ page = 1, tab = 'all', data }: PhotographySectionsProps) {
  const stories = data ? data.stories : photoStories;
  const day = data ? data.photoOfTheDay : photoOfTheDay;
  const weekly = data ? data.weekly : weeklyBest;
  const special = data ? data.special : specialPhotoStory;
  const archive = data ? data.archive : photoArchive;
  // The mosaic shows the lead photo plus two more frames of the special story.
  const mosaic = data
    ? [special?.frames?.[1]?.image ?? special?.image, special?.frames?.[2]?.image ?? special?.image]
    : [photoStories[2].image, photoStories[6].image];

  const totalPages = Math.max(1, Math.ceil(stories.length / STORIES_PER_PAGE));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const visible = stories.slice((current - 1) * STORIES_PER_PAGE, current * STORIES_PER_PAGE);

  return (
    <>
      {stories.length > 0 && (
        // scroll-mt clears the sticky tab bar when a page link jumps to #stories
        <section id="stories" aria-label="ছবিতে দেখা গল্প" className="mx-auto max-w-[1105px] scroll-mt-16 px-5 py-14 md:py-20">
          <PhotoSectionTitle title="ছবিতে দেখা গল্প" note={`${toBengaliDigits(stories.length)}টি ফটোস্টোরি`} />
          <PhotoStoryGrid stories={visible} />
          <PagePagination page={current} totalPages={totalPages} hrefFor={(p) => storiesHref(tab, p)} label="ফটোস্টোরির পাতা" />
        </section>
      )}

      {day && (
        <section aria-label="আজকের সেরা ছবি" className="bg-paper py-14 md:py-20">
          <div className="mx-auto max-w-[1105px] px-5">
            <PhotoSectionTitle title="আজকের সেরা ছবি" note={day.date} />
            <Link href={href.photo(day.id)} className="group grid gap-8 lg:grid-cols-[1fr_280px] lg:items-end">
              <div className="overflow-hidden">
                <img
                  src={day.image}
                  alt={day.title}
                  className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <div>
                <h3 className="font-display text-3xl font-bold leading-tight text-ink transition-colors duration-150 group-hover:text-brand">
                  {day.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{day.description}</p>
                <p className="mt-5 space-y-1 border-t border-line pt-4 text-sm text-ink-muted">
                  <span className="flex items-center gap-2"><CameraIcon className="h-4 w-4 text-brand" />{day.photographer}</span>
                  <span className="flex items-center gap-2"><MapPinIcon className="h-4 w-4 text-brand" />{day.location}</span>
                </p>
              </div>
            </Link>
          </div>
        </section>
      )}

      {weekly.length > 0 && (
        <section aria-label="সপ্তাহের সেরা আলোকচিত্র" className="bg-brand-dark py-14 md:py-20">
          <div className="mx-auto max-w-[1105px] px-5">
            <PhotoSectionTitle title="সপ্তাহের সেরা আলোকচিত্র" note="সম্পাদকের বাছাই" dark />
          </div>
          <ul className="no-scrollbar mx-auto flex max-w-[1105px] snap-x snap-mandatory gap-4 overflow-x-auto px-5">
            {weekly.map((p) => (
              <li key={p.id} className="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[30%]">
                <Link href={href.photo(p.id)} className="group block w-full">
                  <div className="overflow-hidden">
                    <img
                      src={p.image}
                      alt={p.title}
                      loading="lazy"
                      className="aspect-[4/5] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <h3 className="mt-3 font-semibold text-white transition-colors duration-150 group-hover:text-brand-accent">{p.title}</h3>
                  <p className="mt-0.5 text-xs text-white/60">{p.photographer} · {p.location}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {special && (
        <section aria-label="বিশেষ ফটোস্টোরি" className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
          <PhotoSectionTitle title="বিশেষ ফটোস্টোরি" />
          <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
            <Link href={href.photo(special.id)} className="grid aspect-[3/2] grid-cols-3 grid-rows-2 gap-2" aria-label={special.title}>
              <img src={special.image} alt="" className="col-span-2 row-span-2 h-full w-full object-cover" />
              <img src={mosaic[0]} alt="" className="h-full w-full object-cover" />
              <img src={mosaic[1]} alt="" className="h-full w-full object-cover" />
            </Link>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-brand">{toBengaliDigits(special.count)}টি ছবির দীর্ঘ ফটোস্টোরি</span>
              <h3 className="mt-2 font-display text-3xl font-bold leading-tight text-ink md:text-4xl">
                <Link href={href.photo(special.id)} className="transition-colors duration-150 hover:text-brand">
                  {special.title}
                </Link>
              </h3>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">{special.description}</p>
              <p className="mt-5 text-sm text-ink-muted">
                {special.photographer} · {special.location} · {special.date}
              </p>
              <Link
                href={href.photo(special.id)}
                className="mt-auto inline-flex w-fit items-center gap-2 border-b-2 border-brand pb-1 pt-6 text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
              >
                ফটোস্টোরিটি দেখুন <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {archive.length > 0 && (
        <section aria-label="ফটো আর্কাইভ" className="bg-paper py-14 md:py-20">
          <div className="mx-auto max-w-[1105px] px-5">
            <PhotoSectionTitle title="ফটো আর্কাইভ" note="ইতিহাসের ফ্রেম" />
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-6">
              {archive.map((a) => (
                <li key={a.id}>
                  <Link href={href.photo(a.id)} className="group block">
                    <div className="overflow-hidden">
                      <img
                        src={a.image}
                        alt={a.title}
                        loading="lazy"
                        className="aspect-square w-full object-cover grayscale transition-[filter,transform] duration-300 ease-out group-hover:scale-[1.03] group-hover:grayscale-0"
                      />
                    </div>
                    <p className="mt-3 font-display text-2xl font-bold text-brand">{a.year}</p>
                    <p className="text-sm text-ink transition-colors duration-150 group-hover:text-brand">{a.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
