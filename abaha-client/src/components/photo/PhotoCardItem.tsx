import Link from 'next/link';
import { PhotoCardVisual } from './PhotoCardVisual';
import { ShareCardButton } from './ShareCardButton';
import { href } from '@/constants/routes';
import type { PhotoCard } from '@/data/photos';

export function PhotoCardItem({ card }: { card: PhotoCard }) {
  const link = href.photo(card.id);
  return (
    <article className="flex flex-col">
      <Link href={link} aria-label={card.headline} className="group block transition-opacity duration-150 hover:opacity-95">
        <PhotoCardVisual card={card} />
      </Link>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-xs text-ink-muted">
          সূত্র: {card.source} · {card.date}
        </p>
        <ShareCardButton title={card.headline} path={link} />
      </div>
    </article>
  );
}
