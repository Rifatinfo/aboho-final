'use client';

import { heroSideStories, heroStory, type Story } from "./home";

export type HeroStory = { category: string; title: string; deck: string; image: string; href?: string };
type SideStory = Pick<Story, "id" | "category" | "title" | "image" | "href">;

/** Lead story and the three related stories. Defaults to the shipped teasers when no CMS data is given. */
export function HeroSection({ story = heroStory, related = heroSideStories }: { story?: HeroStory; related?: SideStory[] }) {
  return (
    <section aria-label="প্রধান খবর" className="relative w-full overflow-hidden bg-black text-white">
      <img src={story.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
      <div className="absolute inset-0 bg-black/40" aria-hidden="true" />

      {/* Fills the screen below the header on every device (svh: stays put while mobile browser bars show/hide). */}
      <div className="relative mx-auto flex min-h-[calc(100svh-var(--site-header-h))] max-w-6xl flex-col justify-end px-4 pb-8 pt-24 lg:px-6 lg:pb-10">
        <a href={story.href ?? "#"} className="group block max-w-2xl">
          <span className="text-sm font-semibold text-white/80">{story.category}</span>
          <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl lg:leading-[1.15]">
            {story.title}
          </h1>
          {/* lg:mt-[13px] (not 16px) reproduces the design's title→excerpt spacing at desktop width. */}
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 lg:mt-[13px] lg:text-lg">{story.deck}</p>
        </a>

        <ul className="mt-10 grid grid-cols-1 gap-5 border-t border-white/20 pt-6 md:grid-cols-3 md:gap-8">
          {related.map((s) => (
            <li key={s.id}>
              <a href={s.href ?? "#"} className="group flex items-start gap-4">
                <img src={s.image} alt="" className="h-16 w-24 shrink-0 rounded-sm object-cover lg:h-[72px] lg:w-28" />
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white/70">{s.category}</span>
                  <p className="mt-0.5 text-[15px] font-semibold leading-snug text-white group-hover:text-white/80">{s.title}</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
