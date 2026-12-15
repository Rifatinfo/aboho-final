import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { ChapterHero } from './ChapterHero';
import { ChapterCard } from './ChapterCard';
import { ChapterSectionHeading } from './ChapterSectionHeading';
import { CollectionExplorer } from './CollectionExplorer';
import { chapters as shippedChapters, featuredChapterId, type Chapter } from '@/data/chapters';
import { href } from '@/constants/routes';
import { dayParts, daysUntil, formatDate, formatRange, getStatus } from '@/utils/chapter';
import { toBengaliDigits } from '@/utils/bengali';

const mosaicIds = ['climate-coast', 'ekushey', 'boishakh-1433', 'old-dhaka-heritage', 'durga-puja', 'women-day', 'environment-day'];

/** The /special route composed by the CMS. */
export interface ChaptersPageData {
  hero?: Chapter;
  mosaic: Chapter[];
  chapters: Chapter[];
}

/** `/special`. `today` ("YYYY-MM-DD", Dhaka) decides which chapters are ongoing, upcoming or past. */
export function ChaptersPage({ today, data }: { today: string; data?: ChaptersPageData }) {
  const chapters = data ? data.chapters : shippedChapters;
  const hero = data ? data.hero : chapters.find((c) => c.id === featuredChapterId) ?? chapters[0];
  const mosaic = data ? data.mosaic : mosaicIds.map((id) => chapters.find((c) => c.id === id)).filter((c): c is Chapter => Boolean(c));
  const [large, ...others] = mosaic;
  const medium = others.slice(0, 2);
  const small = others.slice(2, 6);

  const ongoing = chapters.filter((c) => getStatus(c, today) === 'ongoing');
  const upcoming = chapters.filter((c) => getStatus(c, today) === 'upcoming').sort((a, b) => a.start.localeCompare(b.start));
  const past = chapters.filter((c) => getStatus(c, today) === 'past').sort((a, b) => b.start.localeCompare(a.start));

  return (
    <div className="w-full bg-white">
      {hero && <ChapterHero chapter={hero} today={today} as="h2" />}
      <h1 className="sr-only">বিশেষ চ্যাপ্টার</h1>

      <section aria-label="আলোচিত আয়োজন" className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
        <ChapterSectionHeading title="আলোচিত আয়োজন" note="পাঠকের সবচেয়ে প্রিয় বিশেষ চ্যাপ্টার" />
        {large && (
          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <ChapterCard chapter={large} today={today} size="large" />
            <div className="grid gap-5">
              {medium.map((c) => (
                <ChapterCard key={c.id} chapter={c} today={today} size="medium" />
              ))}
            </div>
          </div>
        )}
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {small.map((c) => (
            <li key={c.id}>
              <ChapterCard chapter={c} today={today} />
            </li>
          ))}
        </ul>
      </section>

      {ongoing.length > 0 && (
        <section aria-label="চলমান ক্যাম্পেইন" className="bg-brand py-14 md:py-20">
          <div className="mx-auto max-w-[1105px] px-5">
            <ChapterSectionHeading title="চলমান ক্যাম্পেইন" note="এই মুহূর্তে চলছে" dark />
            <ul className="grid gap-5 md:grid-cols-2">
              {ongoing.map((c) => (
                <li key={c.id}>
                  <Link href={href.chapter(c.id)} className="group grid h-full grid-cols-[120px_1fr] bg-white sm:grid-cols-[180px_1fr]">
                    <div className="overflow-hidden">
                      <img src={c.cover} alt="" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]" />
                    </div>
                    <div className="flex flex-col p-5">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
                        <span className="h-1.5 w-1.5 rounded-full bg-live" /> চলমান · {c.subcategory}
                      </span>
                      <h3 className="mt-2 font-display text-xl font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                        {c.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{c.intro}</p>
                      <span className="mt-auto pt-3 text-xs text-ink-faint">{formatRange(c)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-label="আসন্ন দিবস" className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
          <ChapterSectionHeading title="আসন্ন দিবস" note="সামনে যে আয়োজনগুলো আসছে" />
          <ul className="divide-y divide-line border-y border-line">
            {upcoming.map((c) => {
              const { day, month } = dayParts(c.start);
              const days = daysUntil(c.start, today);
              return (
                <li key={c.id}>
                  <Link href={href.chapter(c.id)} className="group grid grid-cols-[72px_1fr] items-center gap-5 py-5 md:grid-cols-[96px_1fr_auto]">
                    <div className="text-center" style={{ color: c.theme.bg }}>
                      <p className="font-display text-4xl font-black leading-none md:text-5xl">{day}</p>
                      <p className="mt-1 text-xs font-semibold">{month}</p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-brand">{c.subcategory}</span>
                      <h3 className="mt-1 font-display text-xl font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                        {c.title}
                      </h3>
                    </div>
                    <span className="col-start-2 text-sm text-ink-muted md:col-start-3">
                      {days === 0 ? 'আজ' : `আর ${toBengaliDigits(days)} দিন`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <CollectionExplorer today={today} chapters={chapters} />

      {past.length > 0 && (
        <section aria-label="সাম্প্রতিক বিশেষ আয়োজন" className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
          <ChapterSectionHeading title="সাম্প্রতিক বিশেষ আয়োজন" />
          <ul className="grid gap-5 md:grid-cols-3">
            {past.slice(0, 3).map((c) => (
              <li key={c.id}>
                <ChapterCard chapter={c} today={today} size="medium" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="বিশেষ চ্যাপ্টার আর্কাইভ" className="border-t border-line bg-canvas py-14 md:py-20">
        <div className="mx-auto max-w-[1105px] px-5">
          <ChapterSectionHeading title="বিশেষ চ্যাপ্টার আর্কাইভ" note={`${toBengaliDigits(past.length)}টি প্রকাশিত চ্যাপ্টার`} />
          <ul className="grid gap-x-10 md:grid-cols-2">
            {past.map((c) => (
              <li key={c.id} className="border-b border-line">
                <Link href={href.chapter(c.id)} className="group flex items-center gap-4 py-4">
                  <span aria-hidden="true" className="h-10 w-1 shrink-0" style={{ backgroundColor: c.theme.bg }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-faint">{formatDate(c.start)} · {c.subcategory}</p>
                    <p className="truncate font-semibold text-ink transition-colors duration-150 group-hover:text-brand">{c.title}</p>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-ink-faint transition-colors duration-150 group-hover:text-brand" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
