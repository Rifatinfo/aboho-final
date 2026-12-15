
import { PlayBadge } from '@/components/home/PlayBadge';
import type { Article } from '../../types/article';
import Link from 'next/link';

export function StoryGrid({ articles }: { articles: Article[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 md:gap-x-6 md:gap-y-10">
      {articles.map((a) => (
        <li key={a.id}>
          <Link href={`/news/${a.id}`} className="group flex h-full flex-col">
            <div className="relative aspect-[4/3] overflow-hidden">
              <img
                src={a.image}
                alt=""
                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
              {a.format === 'ভিডিও সংবাদ' && (
                <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge />
            </span>
              )}
            </div>
            <span className="mt-3 text-xs font-semibold text-brand">{a.category}</span>
            <h3 className="mt-1 text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
              {a.title}
            </h3>
            <span className="mt-auto pt-2 text-xs text-ink-faint">{a.author}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
