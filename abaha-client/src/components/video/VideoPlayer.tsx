'use client';

import { useState } from 'react';
import { PlayBadge } from '@/components/home/PlayBadge';
import { isLive } from '@/utils/videos';
import type { PlayableVideo } from '@/types/video';

/** Same fallback clip as the home page's VideoModal, until each video has its own `youtubeId`. */
const FALLBACK_YOUTUBE_ID = 'LXb3EKWsInQ';

export function VideoPlayer({ video }: { video: PlayableVideo }) {
  const [playing, setPlaying] = useState(false);
  const live = isLive(video);

  if (playing) {
    return (
      <div className="aspect-video w-full overflow-hidden bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${video.youtubeId ?? FALLBACK_YOUTUBE_ID}?autoplay=1&rel=0`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`${video.title} — ভিডিওটি চালান`}
      className="group relative block aspect-video w-full overflow-hidden bg-night-soft text-left"
    >
      <img src={video.image} alt="" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]" />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />
      <span className="absolute inset-0 flex items-center justify-center">
        <PlayBadge size="lg" />
      </span>
      {live ? (
        <span className="absolute left-4 top-4 flex items-center gap-1.5 bg-live px-2.5 py-1 text-xs font-bold text-white">
          <span className="h-1.5 w-1.5 theme-light animate-pulse rounded-full bg-white" /> লাইভ
        </span>
      ) : (
        <span className="absolute bottom-4 right-4 bg-black/80 px-2 py-1 text-xs font-semibold tabular-nums text-white">
          {video.duration}
        </span>
      )}
    </button>
  );
}
