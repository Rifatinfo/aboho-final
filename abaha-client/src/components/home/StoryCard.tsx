'use client';
import { Story } from './home';
import { PlayBadge } from './PlayBadge';

type StoryCardProps = {
  story: Story;
  video?: boolean;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
  aspect?: string;
  onPlay?: (story: Story) => void;
};

export function StoryCard({ story, video = false, tone = 'light', size = 'md', aspect = 'aspect-[4/3]', onPlay }: StoryCardProps) {
  const onDark = tone === 'dark';
  const inner = (
    <>
      <div className={`relative w-full overflow-hidden rounded-sm bg-ink-line ${aspect}`}>
        <img
          src={story.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {video && (
          <>
            <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge />
            </span>
            {story.duration && (
              <span className="absolute bottom-2 right-2 rounded-sm bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">
                {story.duration}
              </span>
            )}
          </>
        )}
      </div>
      <span className={`mt-3 text-xs font-semibold ${onDark ? 'text-white/75' : 'text-brand'}`}>{story.category}</span>
      <h3
        className={`mt-1 font-semibold leading-snug transition-colors duration-150 ${size === 'sm' ? 'line-clamp-2 min-h-[2.75em] text-[15px]' : 'text-[17px]'} ${
          onDark ? 'text-white group-hover:text-white/85' : 'text-ink group-hover:text-brand'
        }`}
      >
        {story.title}
      </h3>
      <span className={`mt-auto pt-2 text-xs ${onDark ? 'text-white/60' : 'text-ink-muted'}`}>{story.time}</span>
    </>
  );

  return (
    <article className="group flex h-full flex-col">
      {onPlay ? (
        <button
          type="button"
          onClick={() => onPlay(story)}
          aria-label={`ভিডিও দেখুন: ${story.title}`}
          className="flex h-full flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          {inner}
        </button>
      ) : (
        <a href={story.href ?? "#"} className="flex h-full flex-col focus:outline-none">
          {inner}
        </a>
      )}
    </article>
  );
}