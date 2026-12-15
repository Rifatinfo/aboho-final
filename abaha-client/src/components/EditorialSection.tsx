import React from 'react';
import { HeadphonesIcon, PlayIcon } from 'lucide-react';
import { SectionHeading } from './news/SectionHeading';
import { StoryCard } from './news/StoryCard';
import { editorialLead, editorialList } from './home/home';

export function EditorialSection() {
  return (
    <section className="w-full bg-white py-12 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <SectionHeading title="সম্পাদকীয়" />

        <div className="grid items-center gap-8 lg:grid-cols-3">
          <a href="#" className="group relative block overflow-hidden lg:col-span-2">
            <img src={editorialLead.image} alt="" className="aspect-[16/9] w-full object-cover" />
            <PlayIcon className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 fill-brand-accent text-brand-accent transition-transform duration-200 ease-out group-hover:scale-110" />
          </a>
          <div>
            <span className="text-sm text-brand">{editorialLead.category}</span>
            <h3 className="mt-2 font-display text-2xl font-bold leading-tight text-ink md:text-[28px]">{editorialLead.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{editorialLead.description}</p>
            <button
              type="button"
              className="mt-6 inline-flex items-center gap-2 bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-dark"
            >
              <HeadphonesIcon className="h-4 w-4" /> এখনই শুনুন
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4 md:gap-6">
          {editorialList.map((e) => (
            <StoryCard key={e.title} {...e} aspect="aspect-[16/10]" />
          ))}
        </div>
      </div>
    </section>
  );
}
