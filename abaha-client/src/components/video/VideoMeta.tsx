import { EyeIcon } from 'lucide-react';
import { formatViews } from '@/utils/videos';
import type { PlayableVideo } from '@/types/video';

export function VideoMeta({ video, dark = false }: { video: PlayableVideo; dark?: boolean }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-xs ${dark ? 'text-white/55' : 'text-ink-faint'}`}>
      <span className="flex items-center gap-1">
        <EyeIcon className="h-3.5 w-3.5" /> {formatViews(video.views)} বার দেখা
      </span>
      <span aria-hidden="true">·</span>
      <span>{video.time}</span>
    </p>
  );
}
