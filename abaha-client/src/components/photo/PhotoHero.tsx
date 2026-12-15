import Link from 'next/link';
import { ArrowRightIcon, CameraIcon, ImagesIcon, MapPinIcon } from 'lucide-react';
import { href } from '@/constants/routes';
import { toBengaliDigits } from '@/utils/bengali';
import type { PhotoStory } from '@/data/photos';

type PhotoHeroProps = {
  story: PhotoStory;
  /** On the detail page the hero is the page itself, so it drops the call to action. */
  asLink?: boolean;
  as?: 'h1' | 'h2';
};

export function PhotoHero({ story, asLink = true, as: Heading = 'h1' }: PhotoHeroProps) {
  return (
    <section aria-label="প্রধান ফটোস্টোরি" className="relative h-[78vh] min-h-[520px] w-full overflow-hidden bg-night">
      <img src={story.image} alt={story.title} className="h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto grid max-w-[1105px] gap-6 px-5 pb-10 md:grid-cols-[1fr_auto] md:items-end md:pb-14">
          <div className="max-w-2xl text-white">
            <p className="flex items-center gap-2 text-sm text-white/70">
              <ImagesIcon className="h-4 w-4" />
              {story.count > 1 ? `ফটোস্টোরি · ${toBengaliDigits(story.count)}টি ছবি` : 'আলোকচিত্র'}
            </p>
            <Heading className="mt-3 font-display text-4xl font-extrabold leading-[1.1] md:text-6xl">{story.title}</Heading>
            <p className="mt-4 text-base leading-relaxed text-white/80 md:text-lg">{story.description}</p>
            {asLink && (
              <Link
                href={href.photo(story.id)}
                className="theme-light mt-6 inline-flex items-center gap-2 bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-brand-accent"
              >
                গল্পটি দেখুন <ArrowRightIcon className="h-4 w-4" />
              </Link>
            )}
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-white/25 pt-4 text-xs text-white/70 md:block md:space-y-3 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <div>
              <dt className="flex items-center gap-1.5 text-white/50"><CameraIcon className="h-3.5 w-3.5" />আলোকচিত্রী</dt>
              <dd className="mt-0.5 text-sm text-white">{story.photographer}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-white/50"><MapPinIcon className="h-3.5 w-3.5" />স্থান</dt>
              <dd className="mt-0.5 text-sm text-white">{story.location}</dd>
            </div>
            <div>
              <dt className="text-white/50">প্রকাশ</dt>
              <dd className="mt-0.5 text-sm text-white">{story.date}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
