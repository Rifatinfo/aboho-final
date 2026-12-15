'use client';

import { useState } from 'react';
import { ChapterCard } from './ChapterCard';
import { ChapterSectionHeading } from './ChapterSectionHeading';
import { chapterCollections, chapters as shippedChapters, type Chapter } from '@/data/chapters';
import { toBengaliDigits } from '@/utils/bengali';

/** Collection tabs + sub-category filter. `today` ("YYYY-MM-DD") comes from the server so status tags match the HTML. */
export function CollectionExplorer({ today, chapters = shippedChapters }: { today: string; chapters?: Chapter[] }) {
  const [collectionId, setCollectionId] = useState(chapterCollections[0].id);
  const [sub, setSub] = useState<string | null>(null);
  const collection = chapterCollections.find((c) => c.id === collectionId) ?? chapterCollections[0];
  const inCollection = chapters.filter((c) => c.collection === collection.id);
  const list = sub ? inCollection.filter((c) => c.subcategory === sub) : inCollection;

  const pickCollection = (id: string) => {
    setCollectionId(id);
    setSub(null);
  };

  return (
    <section aria-label="বিশেষ চ্যাপ্টার সংগ্রহ" className="bg-paper py-14 md:py-20">
      <div className="mx-auto max-w-[1105px] px-5">
        <ChapterSectionHeading title="চ্যাপ্টার সংগ্রহ" note="পাঁচটি সংগ্রহে সাজানো সব বিশেষ আয়োজন" />

        <div className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <div role="tablist" aria-label="সংগ্রহ" className="flex min-w-max gap-2">
            {chapterCollections.map((c, i) => {
              const active = c.id === collection.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => pickCollection(c.id)}
                  className={`flex items-baseline gap-2 whitespace-nowrap border px-4 py-2.5 text-sm transition-colors duration-150 ${
                    active ? 'border-ink bg-ink font-semibold text-white' : 'border-ink/15 bg-white text-ink hover:border-ink/40'
                  }`}
                >
                  <span className={active ? 'text-white/60' : 'text-ink-faint'}>{toBengaliDigits(i + 1)}.</span>
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
          <ul aria-label={`${collection.label} — উপবিভাগ`} className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-l lg:border-ink/15">
            {[null, ...collection.subs].map((s) => {
              const active = sub === s;
              const count = s ? inCollection.filter((c) => c.subcategory === s).length : inCollection.length;
              return (
                <li key={s ?? 'all'}>
                  <button
                    type="button"
                    onClick={() => setSub(s)}
                    aria-pressed={active}
                    className={`flex w-full items-center justify-between gap-3 border px-3 py-1.5 text-left text-sm transition-colors duration-150 lg:-ml-px lg:border-0 lg:border-l-2 lg:py-2.5 lg:pl-4 ${
                      active ? 'border-brand font-semibold text-brand' : 'border-ink/15 text-ink-muted hover:text-ink lg:border-transparent'
                    }`}
                  >
                    {s ?? 'সব'}
                    <span className="text-xs text-ink-faint">{toBengaliDigits(count)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {list.length > 0 ? (
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c) => (
                <li key={c.id}>
                  <ChapterCard chapter={c} today={today} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex min-h-[200px] items-center justify-center border border-dashed border-ink/20 px-6 text-center text-sm text-ink-muted">
              এই উপবিভাগে এখনো কোনো চ্যাপ্টার প্রকাশিত হয়নি।
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
