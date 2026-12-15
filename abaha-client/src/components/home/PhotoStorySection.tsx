'use client';

import { photoStories, type Story } from "./home";
import { SectionHeading } from "./SectionHeading";

export function PhotoStorySection({ stories = photoStories }: { stories?: Pick<Story, "id" | "category" | "title" | "image" | "href">[] }) {
  return (
    <section aria-labelledby="photo-heading" className="w-full bg-brand py-12 lg:py-16">
      <div className="mx-auto max-w-6xl px-4 lg:px-6">
        <SectionHeading id="photo-heading" title="ছবি" tone="dark" href="/photo" />
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((s) => (
            <li key={s.id}>
              <a href={s.href ?? "#"} className="group flex h-full flex-col overflow-hidden rounded-sm bg-brand-light">
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={s.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col px-4 py-3">
                  <span className="text-xs font-semibold text-white/70">{s.category}</span>
                  <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-white">{s.title}</h3>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}