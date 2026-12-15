
import { PlayBadge } from '@/components/home/PlayBadge';
import type { Article } from '../../types/article';
import Link from 'next/link';

export function LeadStory({ article }: { article: Article }) {
  return (
    <Link href={`/news/${article.id}`} className="group relative block aspect-[4/3] overflow-hidden sm:aspect-[16/10]">
      <img
        src={article.image}
        alt=""
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
      />
      {article.format === 'ভিডিও সংবাদ' && (
        <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge size="lg" />
            </span>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/90 via-black/50 to-transparent"
      />
      <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
        <span className="text-xs font-semibold text-brand-accent">{article.category}</span>
        <h2 className="mt-1 text-lg font-semibold leading-snug text-white md:text-2xl">{article.title}</h2>
        <span className="mt-1.5 block text-xs text-white/70">{article.time}</span>
      </div>
    </Link>
  );
}
