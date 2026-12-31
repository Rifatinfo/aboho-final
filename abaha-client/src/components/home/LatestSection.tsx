'use client';

import { PlayIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { env } from '@/lib/env';
import { homeLatestQuery, pickHomeLatest, toLatestStory, type LatestSlots, type LatestStory } from '@/lib/latest';
import type { CmsCard, CmsContentType } from '@/types/cms';
import { SectionHeading } from './SectionHeading';

const REFRESH_MS = 60_000;
const NO_SLOTS: LatestSlots = [];

/** Commentary formats get a highlighted kicker, so readers can tell views from reporting at a glance. */
const HIGHLIGHT: CmsContentType[] = ['ANALYSIS', 'OPINION', 'VIDEO_OPINION', 'FACT_CHECK', 'MEDIA_WATCH'];

function Kicker({ story, onDark = false }: { story: LatestStory; onDark?: boolean }) {
  const highlighted = !onDark && HIGHLIGHT.includes(story.type);
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-wide ${
        onDark ? 'text-white/85' : highlighted ? 'rounded-sm bg-brand-soft px-2 py-0.5 text-brand' : 'text-ink-muted'
      }`}
    >
      {story.isVideo && <PlayIcon className="h-2.5 w-2.5 fill-current" aria-hidden="true" />}
      {story.kicker}
      {story.isVideo && story.duration && <span className="font-normal opacity-80">· {story.duration}</span>}
    </span>
  );
}

function Byline({ story, onDark = false }: { story: LatestStory; onDark?: boolean }) {
  return (
    <p className={`flex flex-wrap items-baseline gap-x-1.5 text-[13px] ${onDark ? 'text-white/70' : 'text-ink-muted'}`}>
      {story.author && <span className={`font-semibold ${onDark ? 'text-white' : 'text-ink/75'}`}>{story.author}</span>}
      {story.author && <span aria-hidden="true">·</span>}
      <time dateTime={story.publishedAt} className="text-[12px] tracking-wide">
        {story.dateLabel}
      </time>
    </p>
  );
}

/**
 * সর্বশেষ (articles only): the lead chosen in the CMS as a tall photo card,
 * with a quiet list beside it: articles given a serial (1–5) in the CMS at
 * their place, the newest articles in the others. While the page is open the
 * newest refresh every minute, so they stay the latest. Without a chosen lead,
 * the newest article leads.
 */
export function LatestSection({
  lead: chosenLead,
  initial,
  hero = '',
  slots = NO_SLOTS,
}: {
  lead?: LatestStory | null;
  initial: LatestStory[];
  /** Hero slugs, comma-separated. */
  hero?: string;
  /** Articles given a serial in the CMS: they keep their place in the list when it refreshes. */
  slots?: LatestSlots;
}) {
  const [stories, setStories] = useState(initial);
  const hasLead = Boolean(chosenLead);
  const leadId = chosenLead?.id;

  useEffect(() => {
    let controller: AbortController | null = null;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      controller?.abort();
      controller = new AbortController();
      const heroIds = hero ? hero.split(',') : [];
      const fixed = slots.filter(Boolean).length;
      fetch(`${env.apiUrl}/public${homeLatestQuery(heroIds, leadId, hasLead, fixed)}`, { cache: 'no-store', signal: controller.signal })
        .then((res) => (res.ok ? (res.json() as Promise<{ data?: { items?: CmsCard[] } }>) : null))
        .then((body) => {
          const items = body?.data?.items;
          if (items?.length) setStories(pickHomeLatest(items.map(toLatestStory), heroIds, hasLead, slots));
        })
        .catch(() => {
          /* offline or aborted: keep what is on screen */
        });
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      controller?.abort();
    };
  }, [hero, leadId, hasLead, slots]);

  const [lead, ...rest] = chosenLead ? [chosenLead, ...stories] : stories;
  if (!lead) return null;

  return (
    <section aria-labelledby="latest-heading" className="w-full bg-white py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 lg:px-6">
        <SectionHeading id="latest-heading" title="সর্বশেষ" href="/news" />

        <div className="grid grid-cols-1 gap-2 lg:grid-cols-12 lg:gap-14">
          {/* Lead */}
          <a
            href={lead.href ?? '#'}
            className="group relative isolate flex min-h-[460px] flex-col justify-end overflow-hidden bg-[#0a1c26] lg:col-span-5 lg:min-h-[620px]"
          >
            {lead.image && (
              <img
                src={lead.image}
                alt=""
                className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            )}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#06141c] via-[#06141c]/75 via-45% to-transparent" aria-hidden="true" />
            <div className="p-6 lg:p-7">
              <Kicker story={lead} onDark />
              <h3 className="mt-2 text-[30px] font-bold leading-[1.2] text-white lg:text-[40px] lg:leading-[1.15]">{lead.title}</h3>
              {lead.excerpt && <p className="mt-4 line-clamp-4 text-[16px] font-medium leading-relaxed text-white/90">{lead.excerpt}</p>}
              <div className="mt-4">
                <Byline story={lead} onDark />
              </div>
            </div>
          </a>

          {/* List */}
          {rest.length > 0 && (
            <ul className="flex flex-col divide-y divide-ink-line lg:col-span-7">
              {rest.map((s) => (
                <li key={s.id} className="flex flex-1">
                  <a href={s.href ?? '#'} className="group flex w-full items-center gap-5 py-5 lg:gap-10">
                    <div className="min-w-0 flex-1">
                      <Kicker story={s} />
                      <h3 className="mt-1.5 text-[19px] font-bold leading-snug text-ink decoration-brand/40 decoration-2 underline-offset-[5px] group-hover:underline lg:text-[21px]">
                        {s.title}
                      </h3>
                      <div className="mt-1.5">
                        <Byline story={s} />
                      </div>
                    </div>
                    {s.thumb && (
                      <span className="relative h-[72px] w-[92px] shrink-0 overflow-hidden bg-surface sm:h-[80px] sm:w-[106px]">
                        <img src={s.thumb} alt="" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" />
                        {s.isVideo && (
                          <span className="theme-light absolute bottom-1.5 left-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-brand">
                            <PlayIcon className="ml-px h-2.5 w-2.5 fill-current" />
                          </span>
                        )}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
