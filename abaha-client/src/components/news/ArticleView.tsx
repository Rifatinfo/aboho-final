"use client";

import { PlayBadge } from '@/components/home/PlayBadge';
import React from 'react';

import { EyeIcon } from 'lucide-react';

import { ArticleMeta } from './ArticleMeta';

import { CommentSection } from './comments/CommentSection';

import { useLiveViews } from '@/lib/live-views';

import { formatCount } from '../../utils/bengali';
import type { Article } from '../../types/article';
import { getMostRead, getRelated } from '@/utils/article';
import { articles, newsTabs } from '@/data/articles';
import Link from 'next/link';
import { ShareButtons } from './ShareButtons';
import { MostReadList } from './MostReadList';
import { ColumnHeading } from './ColumnHeading';
import { StoryCard } from './StoryCard';
import { hasRichBody, RichBody } from '@/components/cms/RichBody';
import { AudioPlayer } from '@/components/cms/AudioPlayer';

/** `related` and `mostRead` come from the CMS; without them they are picked from the shipped articles. */
export function ArticleView({ article, related: relatedList, mostRead: mostReadList }: { article: Article; related?: Article[]; mostRead?: Article[] }) {
  const views = useLiveViews(article.id, article.views);
  const related = relatedList ?? getRelated(articles, article, 4);
  const mostRead = mostReadList ?? getMostRead(articles, 5);
  const tabLink = (label: string) => {
    const tab = newsTabs.find((t) => t.label === label);
    return tab ? `/news?tab=${tab.id}` : `/news?topic=${encodeURIComponent(label)}`;
  };

  return (
    <>
    {/* Section strip: the story's category and format, full width under the menu. */}
    <nav aria-label="বিভাগ" className="bg-brand text-white">
      <div className="mx-auto flex max-w-[1105px] items-center gap-3 px-5 py-3 text-[15px]">
        <Link href={tabLink(article.category)} className="font-semibold decoration-white/50 underline-offset-4 transition-colors duration-150 hover:underline">
          {article.category}
        </Link>
        <span aria-hidden="true" className="text-white/60">
          ।
        </span>
        <Link href={tabLink(article.format)} className="text-white/90 decoration-white/50 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline">
          {article.format}
        </Link>
      </div>
    </nav>

    <div className="mx-auto max-w-[1105px] px-5 pb-16 pt-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_300px]">
        <article className="min-w-0">
          <h1 className="font-display text-3xl font-extrabold leading-[1.2] text-ink md:text-[42px]">{article.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">{article.deck}</p>

          <ArticleMeta article={article} views={views} />


          <figure className="mt-6">
            <div className="relative aspect-[16/9] overflow-hidden bg-canvas">
              <img src={article.image} alt={article.caption} className="h-full w-full object-cover" />
              {article.format === 'ভিডিও সংবাদ' && (
                <button
                  type="button"
                  aria-label="ভিডিও চালান"
                  className="group absolute inset-0 flex items-center justify-center bg-black/25 transition-colors duration-150 hover:bg-black/35"
                >
                  <PlayBadge size="lg" />
                </button>
              )}
            </div>
            <figcaption className="mt-2 text-xs text-ink-faint">{article.caption}</figcaption>
          </figure>

          {article.audio && (
            <div className="mt-8">
              <AudioPlayer audio={article.audio} title={article.title} image={article.image} kicker={article.category} />
            </div>
          )}

          <div className="mt-8 space-y-6 text-[17px] leading-[1.9] text-ink">
            {hasRichBody(article.blocks) ? (
              <RichBody blocks={article.blocks} quote={article.quote} />
            ) : article.body.map((p, i) => (
              <React.Fragment key={i}>
                <p>{p}</p>
                {article.quote && i === 1 && (
                  <blockquote className="border-l-4 border-brand py-1 pl-5 font-display text-xl font-semibold leading-snug text-brand md:text-2xl">
                    “{article.quote}”
                  </blockquote>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <ul className="flex flex-wrap gap-2">
              {[article.category, article.region, article.format].map((tag) => (
                <li key={tag}>
                  <Link
                    href={tabLink(tag)}
                    className="block rounded-full border border-line px-3 py-1 text-sm text-ink-muted transition-colors duration-150 hover:border-brand hover:text-brand"
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-sm text-ink-muted">
                <EyeIcon className="h-4 w-4 text-brand" /> {formatCount(views)}
              </span>
              <ShareButtons title={article.title} />
            </div>
          </div>

          <CommentSection />
        </article>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <MostReadList articles={mostRead} showViews currentId={article.id} />
        </aside>
      </div>

      <section className="mt-16">
        <ColumnHeading>আরও পড়ুন</ColumnHeading>
        <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4 md:gap-6">
          {related.map((a) => (
            <StoryCard
              key={a.id}
              to={`/news/${a.id}`}
              category={a.category}
              title={a.title}
              image={a.image}
              time={a.time}
            />
          ))}
        </div>
      </section>
    </div>
    </>
  );
}
