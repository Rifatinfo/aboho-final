import Link from 'next/link';
import { AuthorAvatar } from './AuthorAvatar';
import { getAuthor, type Opinion } from '@/data/opinion';
import { href } from '@/constants/routes';
import { toBengaliDigits } from '@/utils/bengali';

type OpinionListProps = {
  opinions: Opinion[];
  /** On an author page every row has the same author, so the left column shows date and read time instead. */
  showAuthor?: boolean;
};

/** Byline-left, headline-right rows: "সাম্প্রতিক মতামত" and the author page list. */
export function OpinionList({ opinions, showAuthor = true }: OpinionListProps) {
  return (
    <ul className="divide-y divide-ink/10">
      {opinions.map((o) => {
        const author = o.author ?? getAuthor(o.authorId);
        return (
          <li key={o.id}>
            <Link href={href.opinion(o.id)} className="group grid gap-3 py-6 md:grid-cols-[220px_1fr] md:gap-10">
              {showAuthor ? (
                <div className="flex items-center gap-3 md:items-start">
                  <AuthorAvatar author={author} />
                  <div>
                    <p className="text-sm font-semibold text-ink">{author.name}</p>
                    <p className="text-xs text-ink-faint">{o.date}</p>
                  </div>
                </div>
              ) : (
                <div className="text-sm">
                  <p className="font-semibold text-ink">{o.date}</p>
                  <p className="text-xs text-ink-faint">{toBengaliDigits(o.readMinutes)} মিনিটের পাঠ</p>
                </div>
              )}
              <div>
                <h3 className="font-display text-xl font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                  {o.title}
                </h3>
                <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-muted">{o.excerpt}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
