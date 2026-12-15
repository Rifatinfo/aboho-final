import Link from 'next/link';

import { videoHref } from '@/utils/videos';
import type { PlayableVideo } from '@/types/video';
import { VideoThumb } from './VideoThumb';
import { VideoMeta } from './VideoMeta';

type VideoCardProps = {
  video: PlayableVideo;
  dark?: boolean;
  size?: 'sm' | 'lg';
  showDescription?: boolean;
  showCategory?: boolean;
};

export function VideoCard({ video, dark = false, size = 'sm', showDescription = false, showCategory = true }: VideoCardProps) {
  const lg = size === 'lg';
  return (
    <Link href={videoHref(video)} className="group flex h-full flex-col" aria-label={`${video.title} — ভিডিও দেখুন`}>
      <VideoThumb video={video} size={size} showCategory={showCategory} />
      <h3
        className={`mt-3 font-semibold leading-snug transition-colors duration-150 ${
          lg ? 'text-xl md:text-2xl' : 'text-[15px]'
        } ${dark ? 'text-white group-hover:text-brand-accent' : 'text-ink group-hover:text-brand'}`}
      >
        {video.title}
      </h3>
      {showDescription && (
        <p className={`mt-1.5 line-clamp-2 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-ink-muted'}`}>
          {video.description}
        </p>
      )}
      <div className="mt-auto pt-2">
        <VideoMeta video={video} dark={dark} />
      </div>
    </Link>
  );
}
