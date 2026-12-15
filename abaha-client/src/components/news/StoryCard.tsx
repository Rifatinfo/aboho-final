
import { PlayBadge } from '@/components/home/PlayBadge';
import Link from 'next/link';

type StoryCardProps = {
  category: string;
  title: string;
  image: string;
  time?: string;
  duration?: string;
  aspect?: string;
  dark?: boolean;
  to?: string;
};

export function StoryCard({
  category,
  title,
  image,
  time,
  duration,
  aspect = 'aspect-[4/3]',
  dark = false,
  to = '/news/election-admin-reshuffle',
}: StoryCardProps) {
  return (
    <Link href={to} className="group flex flex-col">
      <div className={`relative overflow-hidden ${aspect}`}>
        <img
          src={image}
          alt=""
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {duration && (
          <>
            <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge />
            </span>
            <span className="absolute bottom-2 right-2 bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white">
              {duration}
            </span>
          </>
        )}
      </div>
      <span className={`mt-3 text-xs ${dark ? 'text-white/70' : 'text-brand'}`}>{category}</span>
      <h3
        className={`mt-1 text-[15px] font-semibold leading-snug transition-colors duration-150 ${
          dark ? 'text-white group-hover:text-brand-accent' : 'text-ink group-hover:text-brand'
        }`}
      >
        {title}
      </h3>
      {time && <span className={`mt-1.5 text-xs ${dark ? 'text-white/60' : 'text-ink-faint'}`}>{time}</span>}
    </Link>
  );
}
