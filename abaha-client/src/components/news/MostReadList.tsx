
import { EyeIcon } from 'lucide-react';
import { ColumnHeading } from './ColumnHeading';
import { formatCount, toBengaliDigits } from '../../utils/bengali';
import type { Article } from '../../types/article';
import Link from 'next/link';

type MostReadListProps = { articles: Article[]; showViews?: boolean; currentId?: string };

export function MostReadList({ articles, showViews = false, currentId }: MostReadListProps) {
  return (
    <section>
      <ColumnHeading>সর্বাধিক পঠিত</ColumnHeading>
      <ol>
        {articles.map((a, i) => (
          <li key={a.id} className="border-b border-line last:border-b-0">
            <Link
              href={`/news/${a.id}`}
              aria-current={a.id === currentId ? 'page' : undefined}
              className="group flex gap-4 py-4"
            >
              <span className="w-6 shrink-0 font-display text-2xl font-bold leading-none text-brand/30">
                {toBengaliDigits(i + 1)}
              </span>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-brand">{a.category}</span>
                <h3
                  className={`mt-0.5 text-[15px] font-semibold leading-snug transition-colors duration-150 group-hover:text-brand ${
                    a.id === currentId ? 'text-brand' : 'text-ink'
                  }`}
                >
                  {a.title}
                </h3>
                {showViews && (
                  <span className="mt-1 flex items-center gap-1 text-xs text-ink-faint">
                    <EyeIcon className="h-3.5 w-3.5" /> {formatCount(a.views)} বার পঠিত
                  </span>
                )}
              </div>
              <img src={a.image} alt="" className="h-[60px] w-20 shrink-0 object-cover" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
