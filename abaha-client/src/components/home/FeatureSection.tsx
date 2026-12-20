'use client';

import type { Story } from "./home";

type LeadStory = { category: string; title: string; time: string; image: string; href?: string };
import { SectionHeading } from "./SectionHeading";
import { StoryCard } from "./StoryCard";


export function FeatureSection({ lead, special = [], grid = [] }: { lead: LeadStory; special?: Story[]; grid?: Story[] }) {
  return (
    <section aria-labelledby="feature-heading" className="w-full bg-surface py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 lg:px-6">
        <SectionHeading id="feature-heading" title="তথ্য" href="/news" />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Lead */}
          <a href={lead.href ?? "#"} className="group relative block aspect-[16/10] overflow-hidden rounded-sm bg-black lg:col-span-8 lg:aspect-auto lg:min-h-[440px]">
            <img
              src={lead.image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 p-5 lg:p-8">
              <span className="text-xs font-semibold text-white">{lead.category}</span>
              <h3 className="mt-1 max-w-xl text-xl font-bold leading-snug text-brand-tint lg:text-[30px] lg:leading-tight">
                {lead.title}
              </h3>
              <span className="mt-3 block text-xs text-white/70">{lead.time}</span>
            </div>
          </a>

          {/* Special list — matches lead height. Left out when there's nothing to list. */}
          {special.length > 0 && (
          <div className="flex flex-col lg:col-span-4">
            <h3 className="border-b border-ink-line pb-2 text-lg font-bold text-ink">
              <span className="inline-block border-b-2 border-brand pb-2 -mb-[10px]">বিশেষ</span>
            </h3>
            <ul className="flex flex-1 flex-col justify-between divide-y divide-ink-line">
              {special.map((s) => (
                <li key={s.id} className="flex flex-1 items-center">
                  <a href={s.href ?? "#"} className="group flex w-full items-start gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-semibold text-brand">{s.category}</span>
                      <p className="mt-0.5 text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                        {s.title}
                      </p>
                      <span className="mt-1 block text-xs text-ink-muted">{s.time}</span>
                    </div>
                    <img src={s.image} alt="" className="h-[76px] w-[104px] shrink-0 rounded-sm object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          )}
        </div>

        {grid.length > 0 && (
          <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {grid.map((s) => (
              <li key={s.id}>
                <StoryCard story={s} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

