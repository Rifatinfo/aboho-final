import React, { useRef } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { SectionHeading } from './news/SectionHeading';
import { StoryCard } from './news/StoryCard';
import { factChecks } from './home/home';

export function FactCheckSection() {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth / 3 + 8), behavior: 'smooth' });
  };

  const arrowClass =
    'theme-light flex h-8 w-8 items-center justify-center rounded-full border border-white/60 text-white transition-colors duration-150 hover:bg-white hover:text-brand';

  return (
    <section className="w-full bg-brand py-12 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <SectionHeading
          title="ফ্যাক্ট বিশ্লেষণ"
          dark
          action={
            <div className="flex gap-2">
              <button type="button" aria-label="আগের" onClick={() => scroll(-1)} className={arrowClass}>
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button type="button" aria-label="পরের" onClick={() => scroll(1)} className={arrowClass}>
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          }
        />
        <div ref={trackRef} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 md:mx-0 md:px-0">
          {factChecks.map((f) => (
            <div key={f.title} className="w-[80%] shrink-0 snap-start sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
              <StoryCard {...f} dark aspect="aspect-[4/3]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
