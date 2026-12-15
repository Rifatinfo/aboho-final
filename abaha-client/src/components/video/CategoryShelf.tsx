
import { ROUTES, tabHref } from '@/constants/routes';
import type { Video, VideoTab } from '@/types/video';
import { VideoSectionHeader } from './VideoSectionHeader';
import { VideoCard } from './VideoCard';

type CategoryShelfProps = {
  tab: VideoTab;
  videos: Video[];
  tone: 'white' | 'canvas' | 'dark';
  reverse?: boolean;
};

const toneClass = { white: 'bg-white', canvas: 'bg-canvas', dark: 'bg-brand' };

export function CategoryShelf({ tab, videos, tone, reverse = false }: CategoryShelfProps) {
  const [featured, ...rest] = videos;
  if (!featured) return null;
  const dark = tone === 'dark';

  return (
    <section aria-label={tab.label} className={`w-full py-12 md:py-16 ${toneClass[tone]}`}>
      <div className="mx-auto max-w-[1105px] px-5">
        <VideoSectionHeader title={tab.label} blurb={tab.blurb} dark={dark} viewAllHref={tabHref(ROUTES.VIDEO, 'cat', tab.id)} />
        <div className="grid gap-x-6 gap-y-8 lg:grid-cols-2">
          <div className={reverse ? 'lg:order-2' : ''}>
            <VideoCard video={featured} size="lg" showDescription dark={dark} showCategory={false} />
          </div>
          <ul className="grid grid-cols-1 gap-x-5 gap-y-6 min-[480px]:grid-cols-2">
            {rest.slice(0, 4).map((v) => (
              <li key={v.id}>
                <VideoCard video={v} dark={dark} showCategory={false} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
