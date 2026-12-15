'use client';
import  { useRef } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { StoryCard } from './StoryCard';
import { documentaries, type Story } from './home';


export function DocumentarySection({ stories = documentaries }: { stories?: Story[] }) {
  const trackRef = useRef<HTMLUListElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  const arrow =
    'theme-light flex h-10 w-10 items-center justify-center rounded-full border border-white/40 text-white transition-colors duration-150 hover:bg-white hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <section aria-labelledby="doc-heading" className="w-full overflow-hidden bg-brand py-12 lg:py-16">
      <div className="mx-auto max-w-6xl px-4 lg:px-6">
        <div className="mb-6 flex items-end justify-between gap-4 lg:mb-8">
          <h2 id="doc-heading" className="flex items-center gap-2.5 text-2xl font-bold text-white lg:text-[28px] lg:leading-8">
            <svg viewBox="0 0 12 14" className="h-3.5 w-3" fill="currentColor" aria-hidden="true">
              <path d="M0 0l12 7-12 7z" />
            </svg>
            ফ্যাক্ট বিশ্লেষণ

          </h2>
          <div className="flex gap-2">
            <button type="button" onClick={() => scroll(-1)} aria-label="আগের" className={arrow}>
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => scroll(1)} aria-label="পরের" className={arrow}>
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <ul
          ref={trackRef}
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-4 px-4 lg:mx-0 lg:scroll-px-0 lg:px-0"
        >
          {stories.map((s) => (
            <li key={s.id} className="w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-[calc((100%-2.5rem)/3)]">
              <StoryCard story={s} video tone="dark" aspect="aspect-[4/3]" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}