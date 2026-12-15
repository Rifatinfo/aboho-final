import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';

type VideoSectionHeaderProps = {
  title: string;
  blurb?: string;
  dark?: boolean;
  /** Shows "সব দেখুন" linking to the full category. */
  viewAllHref?: string;
  /** h1 on a filtered category page, h2 everywhere else. */
  as?: 'h1' | 'h2';
};

export function VideoSectionHeader({ title, blurb, dark = false, viewAllHref, as: Heading = 'h2' }: VideoSectionHeaderProps) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <Heading className={`flex items-center gap-2 font-display text-2xl font-bold md:text-[28px] ${dark ? 'text-white' : 'text-brand'}`}>
          <span aria-hidden="true" className={`text-sm ${dark ? 'text-brand-accent' : ''}`}>▶</span>
          {title}
        </Heading>
        {blurb && <p className={`mt-1 text-sm ${dark ? 'text-white/55' : 'text-ink-muted'}`}>{blurb}</p>}
      </div>
      {viewAllHref && (
        <Link
          href={viewAllHref}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150 ${
            dark ? 'text-white/70 hover:text-white' : 'text-ink-muted hover:text-brand'
          }`}
        >
          সব দেখুন <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
