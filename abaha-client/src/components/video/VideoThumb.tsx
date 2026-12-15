import { PlayBadge } from '@/components/home/PlayBadge';
import { isLive } from '@/utils/videos';
import type { PlayableVideo } from '@/types/video';

type VideoThumbProps = {
  video: PlayableVideo;
  size?: 'sm' | 'lg';
  showCategory?: boolean;
  className?: string;
};

export function VideoThumb({ video, size = 'sm', showCategory = true, className = 'aspect-video' }: VideoThumbProps) {
  const live = isLive(video);

  return (
    <div className={`relative overflow-hidden bg-night-soft ${className}`}>
      <img
        src={video.image}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
      />
      <div className="absolute inset-0 bg-black/10 transition-colors duration-200 group-hover:bg-black/30" aria-hidden="true" />

      <span className="absolute inset-0 flex items-center justify-center">
        <PlayBadge size={size} />
      </span>

      {showCategory && (
        <span className="absolute left-2 top-2 bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          {video.category}
        </span>
      )}

      {live ? (
        <span className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-live px-2 py-0.5 text-[11px] font-bold text-white">
          <span className="h-1.5 w-1.5 theme-light animate-pulse rounded-full bg-white" /> লাইভ
        </span>
      ) : (
        <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">
          {video.duration}
        </span>
      )}
    </div>
  );
}
