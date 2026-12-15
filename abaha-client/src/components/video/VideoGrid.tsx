import { VideoCard } from './VideoCard';
import type { PlayableVideo } from '@/types/video';

type VideoGridProps = {
  videos: PlayableVideo[];
  dark?: boolean;
  showDescription?: boolean;
  /** A swipeable row on phones instead of a stacked list (used on the dark "এখন আলোচনায়" band). */
  scrollOnMobile?: boolean;
};

export function VideoGrid({ videos, dark = false, showDescription = false, scrollOnMobile = false }: VideoGridProps) {
  if (videos.length === 0) return null;

  const layout = scrollOnMobile
    ? 'no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4'
    : 'grid grid-cols-1 gap-x-5 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-4';

  return (
    <ul className={layout}>
      {videos.map((v) => (
        <li key={v.id} className={scrollOnMobile ? 'w-[75%] shrink-0 snap-start sm:w-auto' : ''}>
          <VideoCard video={v} dark={dark} showDescription={showDescription} />
        </li>
      ))}
    </ul>
  );
}
