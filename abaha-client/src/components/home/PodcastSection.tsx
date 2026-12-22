'use client';
import { ArrowRightIcon, FileTextIcon, HeadphonesIcon } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading } from './SectionHeading';
import type { Story } from './home';
import { PlayBadge } from './PlayBadge';
import { StoryCard } from './StoryCard';

type PodcastLead = Omit<Story, "time"> & { time?: string; duration?: string; excerpt?: string };

/** The house editorial featured at the top of the section. */
export type HouseEditorial = {
  title: string;
  image: string;
  href: string;
  dateLabel: string;
  excerpt?: string;
  author: string;
  designation?: string;
};

function EditorialFeature({ editorial }: { editorial: HouseEditorial }) {
  return (
    <article className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
      <Link href={editorial.href} tabIndex={-1} aria-hidden="true" className="group relative block overflow-hidden bg-ink/5 lg:col-span-8">
        {editorial.image && (
          // eslint-disable-next-line @next/next/no-img-element -- CMS images come from the API's image host
          <img
            src={editorial.image}
            alt=""
            className="aspect-video w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        )}
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 bg-brand px-2.5 py-1.5 text-[13px] font-semibold text-white shadow-sm">
          <FileTextIcon className="h-3.5 w-3.5" aria-hidden="true" />
          আজকের সম্পাদকীয়
        </span>
      </Link>

      <div className="lg:col-span-4">
        <p className="text-sm font-semibold text-brand">সম্পাদকীয় · {editorial.dateLabel}</p>
        <h3 className="mt-2.5 font-display text-2xl font-bold leading-snug text-ink lg:text-[30px] lg:leading-[1.3]">
          <Link href={editorial.href} className="transition-colors duration-150 hover:text-brand">
            {editorial.title}
          </Link>
        </h3>
        {editorial.excerpt && <p className="mt-4 line-clamp-5 text-[15px] leading-relaxed text-ink-muted">{editorial.excerpt}</p>}
        <p className="mt-4 text-sm text-ink-muted">
          — {editorial.author}
          {editorial.designation ? `, ${editorial.designation}` : ''}
        </p>
        <Link
          href={editorial.href}
          className="group mt-6 inline-flex items-center gap-2 bg-brand px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-dark"
        >
          পুরোটা পড়ুন
          <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function VideoFeature({ lead }: { lead: PodcastLead }) {
  return (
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
  );
}

/**
 * সম্পাদকীয় on the home page: today's house editorial on top (falling back to
 * the curated video lead when no editorial is published), episodes below.
 */
export function PodcastSection({ editorial, lead, episodes = [] }: { editorial?: HouseEditorial | null; lead?: PodcastLead; episodes?: Story[] }) {
  return (
    <section aria-labelledby="podcast-heading" className="w-full bg-surface py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 lg:px-6">
        <SectionHeading id="podcast-heading" title="সম্পাদকীয়" href="/opinion" />

        {editorial ? <EditorialFeature editorial={editorial} /> : lead && <VideoFeature lead={lead} />}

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
