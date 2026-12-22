'use client';
import { ArrowRightIcon, FileTextIcon } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading } from './SectionHeading';
import type { Story } from './home';
import { StoryCard } from './StoryCard';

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

/**
 * সম্পাদকীয় on the home page: the editorial chosen in the CMS (or the house
 * editorial) on top, episodes below.
 */
export function PodcastSection({ editorial, episodes = [] }: { editorial?: HouseEditorial | null; episodes?: Story[] }) {
  return (
    <section aria-labelledby="podcast-heading" className="w-full bg-surface py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 lg:px-6">
        <SectionHeading id="podcast-heading" title="সম্পাদকীয়" href="/opinion" />

        {editorial && <EditorialFeature editorial={editorial} />}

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
