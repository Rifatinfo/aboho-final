'use client';
import { HeadphonesIcon } from 'lucide-react';
import { SectionHeading } from './SectionHeading';
import type { Story } from './home';

type PodcastLead = Omit<Story, "time"> & { time?: string; duration?: string; excerpt?: string };
import { PlayBadge } from './PlayBadge';
import { StoryCard } from './StoryCard';


export function PodcastSection({ lead, episodes = [] }: { lead: PodcastLead; episodes?: Story[] }) {
  return (
    <section aria-labelledby="podcast-heading" className="w-full bg-surface py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 lg:px-6">
        <SectionHeading id="podcast-heading" title="সম্পাদকীয়" href="/opinion" />

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <a href={lead.href ?? "#"} className="group relative block overflow-hidden rounded-sm bg-black lg:col-span-8">
            <img
              src={lead.image}
              alt=""
              className="aspect-video w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge size="lg" />
            </span>
          </a>
          <div className="lg:col-span-4">
            <span className="text-sm font-semibold text-brand">
              {lead.category} · {lead.duration}
            </span>
            <h3 className="mt-2 text-2xl font-bold leading-snug text-ink lg:text-[30px] lg:leading-tight">{lead.title}</h3>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">{lead.excerpt}</p>
            <a
              href={lead.href ?? "#"}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-dark"
            >
              <HeadphonesIcon className="h-4 w-4" />
              এখনই শুনুন
            </a>
          </div>
        </div>

        {episodes.length > 0 && (
          <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {episodes.map((s) => (
              <li key={s.id}>
                <StoryCard story={s} video aspect="aspect-video" size="sm" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}