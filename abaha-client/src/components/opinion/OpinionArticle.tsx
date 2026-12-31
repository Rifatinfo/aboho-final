import React from 'react';
import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { Breadcrumb, type Crumb } from '@/components/news/Breadcrumb';
import { ShareButtons } from '@/components/news/ShareButtons';
import { AuthorAvatar } from './AuthorAvatar';
import { toBengaliDigits } from '@/utils/bengali';
import { hasRichBody, RichBody } from '@/components/cms/RichBody';
import { InteractiveScript } from '@/components/cms/InteractiveScript';
import type { CmsBody, CmsInteractive } from '@/types/cms';
import type { Author } from '@/data/opinion';
import type { ArticleAudio } from '@/types/article';
import { AudioPlayer } from '@/components/cms/AudioPlayer';

type OpinionArticleProps = {
  crumbs: Crumb[];
  kicker: string;
  title: string;
  excerpt: string;
  author: Author;
  /** Author page (columnists only); omitted for the editorial board. */
  authorHref?: string;
  /** Show the writer card under the article; defaults to having an author page. */
  authorCard?: boolean;
  date: string;
  readMinutes: number;
  image?: string;
  caption?: string;
  body: string[];
  /** Rich body from the CMS; replaces `body` when present. */
  blocks?: CmsBody;
  quote?: string;
  /** Narration uploaded in the CMS ("listen to this piece"). */
  audio?: ArticleAudio;
  /** This piece's own animation (CMS → Interactive). */
  interactive?: CmsInteractive | null;
  /** "Views are the author's own" note; off for house editorials. */
  disclaimer?: boolean;
  /** Related sections rendered under the article. */
  children?: React.ReactNode;
};

/**
 * Journal-style article page shared by সম্পাদকীয় (opinion, editorial) and ছবি › মন্তব্য:
 * warm paper masthead, centered headline and byline, a narrow reading column with a drop cap.
 */
export function OpinionArticle({
  crumbs,
  kicker,
  title,
  excerpt,
  author,
  authorHref,
  authorCard = Boolean(authorHref),
  date,
  readMinutes,
  image,
  caption,
  body,
  blocks,
  quote,
  audio,
  interactive,
  disclaimer = true,
  children,
}: OpinionArticleProps) {
  const name = authorHref ? (
    <Link href={authorHref} className="transition-colors duration-150 hover:text-brand">
      {author.name}
    </Link>
  ) : (
    author.name
  );

  return (
    <div className={`w-full bg-white ${interactive ? 'theme-light-page' : ''}`}>
      <header className="bg-paper">
        <div className="mx-auto max-w-site px-5 pt-6">
          <Breadcrumb items={crumbs} />
          <div className="mx-auto max-w-[820px] border-b-4 border-double border-ink pb-10 pt-10 text-center md:pt-14">
            <p className="text-sm font-semibold text-brand">{kicker}</p>
            <h1 className="mt-4 font-display text-4xl font-black leading-[1.18] text-ink md:text-[52px]">{title}</h1>
            <p className="mx-auto mt-5 max-w-[680px] text-lg leading-[1.8] text-ink-muted">{excerpt}</p>
            <div className="mt-8 flex flex-col items-center gap-3">
              <AuthorAvatar author={author} size="md" />
              <div className="text-sm">
                <p className="font-semibold text-ink">{name}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{author.designation}</p>
                <p className="mt-1 text-xs text-ink-faint">
                  {date} · {toBengaliDigits(readMinutes)} মিনিটের পাঠ
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {image && (
        <figure className="mx-auto max-w-site px-5 pt-10">
          <img src={image} alt={caption ?? ''} className="aspect-[16/9] w-full object-cover" />
          {caption && <figcaption className="mt-2 text-xs text-ink-faint">{caption}</figcaption>}
        </figure>
      )}

      <article className="mx-auto max-w-[680px] px-5 py-10 md:py-14">
        {audio && (
          <div className="mb-10">
            <AudioPlayer audio={audio} label="লেখাটি শুনুন" title={title} image={image} kicker={kicker} />
          </div>
        )}
        <div className="space-y-6 text-[18px] leading-[1.95] text-ink">
          {hasRichBody(blocks) ? <RichBody blocks={blocks} quote={quote} variant="journal" /> : body.map((p, i) => (
            <React.Fragment key={i}>
              <p
                className={
                  i === 0
                    ? 'first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:font-black first-letter:leading-[0.9] first-letter:text-brand'
                    : ''
                }
              >
                {p}
              </p>
              {quote && i === 1 && (
                <blockquote className="border-y-2 border-ink py-6 text-center font-display text-2xl font-bold leading-snug text-ink md:text-[28px]">
                  “{quote}”
                </blockquote>
              )}
            </React.Fragment>
          ))}
        </div>
        {interactive && <InteractiveScript interactive={interactive} />}

        {disclaimer ? (
          <p className="mt-8 text-sm italic leading-relaxed text-ink-muted">লেখার মতামত লেখকের নিজস্ব; আবহের সম্পাদকীয় অবস্থানের প্রতিফলন নয়।</p>
        ) : (
          <p className="mt-8 text-sm font-semibold text-ink-muted">— সম্পাদকমণ্ডলী</p>
        )}

        {/* Share bar: label on the left, every network on one line on the right. */}
        <div className="mt-5 flex flex-col gap-3 border-y border-ink/15 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-ink">লেখাটি শেয়ার করুন</p>
          <ShareButtons title={title} />
        </div>

        {authorCard && (
          <aside aria-label="লেখক পরিচিতি" className="mt-10 flex gap-5 bg-paper p-6">
            <AuthorAvatar author={author} size="lg" />
            <div className="min-w-0">
              {author.column && <p className="text-xs font-semibold text-brand">কলাম: {author.column}</p>}
              <p className="mt-1 font-display text-xl font-bold text-ink">{author.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{author.designation}</p>
              {authorHref && (
                <Link
                  href={authorHref}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
                >
                  লেখকের সব লেখা <ArrowRightIcon className="h-4 w-4" />
                </Link>
              )}
            </div>
          </aside>
        )}
      </article>

      {children}
    </div>
  );
}
