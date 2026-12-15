import Link from 'next/link';
import { QuoteIcon } from 'lucide-react';
import { OpinionByline } from './OpinionByline';
import { href } from '@/constants/routes';
import type { Opinion } from '@/data/opinion';

/** Two-column quote cards, used for "আলোচিত মতামত" on the listing and as related reading on articles. */
export function OpinionQuoteGrid({ opinions, showImages = false }: { opinions: Opinion[]; showImages?: boolean }) {
  return (
    <ul className="grid gap-x-10 gap-y-10 md:grid-cols-2">
      {opinions.map((o) => (
        <li key={o.id}>
          <Link href={href.opinion(o.id)} className="group flex h-full flex-col">
            <QuoteIcon className="h-6 w-6 text-brand" aria-hidden="true" />
            <div className="mt-3 flex items-start gap-4">
              {showImages && o.image && (
                <div className="h-20 w-20 shrink-0 overflow-hidden bg-canvas sm:h-[88px] sm:w-[88px]">
                  <img src={o.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05] motion-reduce:transform-none" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand sm:text-2xl">
                  {o.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{o.excerpt}</p>
              </div>
            </div>
            <div className="mt-auto pt-5">
              <OpinionByline opinion={o} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
