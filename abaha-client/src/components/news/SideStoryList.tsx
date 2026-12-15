
import Link from 'next/link';
import type { Article } from '../../types/article';

export function SideStoryList({ articles }: { articles: Article[] }) {
  return (
    <ul>
      {articles.map((a) => (
        <li key={a.id} className="border-b border-line first:pt-0 last:border-b-0">
          <Link href={`/news/${a.id}`} className="group flex items-start gap-4 py-4">
            <div className="min-w-0 flex-1">
              <span className="text-xs font-semibold text-brand">{a.category}</span>
              <h3 className="mt-1 text-base font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                {a.title}
              </h3>
              <span className="mt-1.5 block text-xs text-ink-faint">{a.time}</span>
            </div>
            <img src={a.image} alt="" className="h-[72px] w-24 shrink-0 object-cover" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
