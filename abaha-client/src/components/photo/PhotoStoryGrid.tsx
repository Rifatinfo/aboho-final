import Link from 'next/link';
import { ImagesIcon } from 'lucide-react';
import { href } from '@/constants/routes';
import { toBengaliDigits } from '@/utils/bengali';
import type { PhotoStory } from '@/data/photos';

/** Photo-story cards in even rows: every image is the same 3:4 portrait, so all rows share one height. */
export function PhotoStoryGrid({ stories }: { stories: PhotoStory[] }) {
  return (
    <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {stories.map((s) => (
        <li key={s.id}>
          <Link href={href.photo(s.id)} className="group block">
            <div className="relative overflow-hidden bg-canvas">
              <img
                src={s.image}
                alt={s.title}
                loading="lazy"
                className="aspect-[3/4] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
              <span className="absolute right-3 top-3 flex items-center gap-1 bg-black/60 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                <ImagesIcon className="h-3.5 w-3.5" /> {toBengaliDigits(s.count)}
              </span>
            </div>
            <h3 className="mt-3 text-lg font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
              {s.title}
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              {s.photographer} · {s.location}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
