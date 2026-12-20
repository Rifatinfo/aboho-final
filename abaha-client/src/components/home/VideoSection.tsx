'use client';
import React, { useCallback, useState } from 'react';
import { SectionHeading } from './SectionHeading';
import { StoryCard } from './StoryCard';
import { PlayBadge } from './PlayBadge';
import { VideoModal } from './VideoModal';
import type { Story } from './home';

type LeadVideo = Story & { duration?: string };

export function VideoSection({ lead, below = [], side = [] }: { lead: LeadVideo; below?: Story[]; side?: Story[] }) {
  const [playing, setPlaying] = useState<Story | null>(null);
  const close = useCallback(() => setPlaying(null), []);

  return (
    <section aria-labelledby="video-heading" className="w-full bg-white py-12 lg:py-16">
      <div className="mx-auto max-w-site px-4 lg:px-6">
        <SectionHeading id="video-heading" title="ভিডিও" href="/video" />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left: lead + two below */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <button
              type="button"
              onClick={() => setPlaying(lead)}
              aria-label={`ভিডিও দেখুন: ${lead.title}`}
              className="group relative block aspect-video w-full overflow-hidden rounded-sm bg-black text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <img
                src={lead.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" aria-hidden="true" />
              <span className="absolute inset-0 flex items-center justify-center">
                <PlayBadge size="lg" />
              </span>
              <div className="absolute inset-x-0 bottom-0 p-5 lg:p-7">
                <span className="text-xs font-semibold text-white">
                  {lead.category} · {lead.duration}
                </span>
                <h3 className="mt-1 text-lg font-bold leading-snug text-brand-tint lg:text-[26px] lg:leading-tight">
                  {lead.title}
                </h3>
              </div>
            </button>

            {below.length > 0 && (
              <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {below.map((s) => (
                  <li key={s.id}>
                    <StoryCard story={s} video aspect="aspect-video" onPlay={setPlaying} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right: 2 × 3 grid aligned to left column height. Left out when there's nothing to list. */}
          {side.length > 0 && (
          <div className="min-w-0 lg:relative lg:col-span-5">
            <ul className="grid grid-cols-2 gap-x-5 gap-y-6 lg:absolute lg:inset-0 lg:grid-rows-3 lg:gap-y-5">
              {side.map((s) => (
                <li key={s.id} className="min-h-0">
                  <StoryCard
                    story={s}
                    video
                    size="sm"
                    aspect="aspect-video lg:aspect-auto lg:flex-1 lg:min-h-0"
                    onPlay={setPlaying}
                  />
                </li>
              ))}
            </ul>
          </div>
          )}
        </div>
      </div>

      <VideoModal story={playing} onClose={close} />
    </section>
  );
}
