"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ClockIcon, EyeIcon } from 'lucide-react';

import { formatCount, toBengaliDigits } from '../../utils/bengali';
import type { Article } from '../../types/article';
import { ShareButtons } from './ShareButtons';

/** The author's photo, or their initial when there is no photo (or it fails to load). */
function AuthorPhoto({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- CMS media is served by the API, not next/image
      <img
        src={src}
        alt={name}
        width={40}
        height={40}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-line"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-white"
    >
      {name.replace(/^(ড\.|অধ্যাপক)\s*/, '').charAt(0)}
    </span>
  );
}

export function ArticleMeta({ article, views }: { article: Article; views: number }) {
  const name = article.authorHref ? (
    <Link href={article.authorHref} className="transition-colors duration-150 hover:text-brand">
      {article.author}
    </Link>
  ) : (
    article.author
  );
  return (
    <div className="mt-6 flex flex-col gap-4 border-y border-line py-4 md:flex-row md:items-center md:justify-between md:gap-8">
      <div className="flex min-w-0 items-center gap-3">
        <AuthorPhoto key={article.authorImage ?? ''} name={article.author} src={article.authorImage} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{name}</p>
          <p className="text-xs text-ink-muted">
            {article.authorDesignation ? `${article.authorDesignation} · ` : ''}প্রকাশ: {article.publishedAt}
          </p>
        </div>
      </div>
      {/* One row from tablet up (stats, then Facebook/X/copy); on phones the stats sit above every network. */}
      <div className="flex shrink-0 flex-col items-start gap-3 md:flex-row md:items-center md:gap-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="flex items-center gap-1.5 text-sm text-ink">
          <EyeIcon className="h-4 w-4 text-brand" />
          <span className="font-semibold">{formatCount(views)}</span>
          <span className="text-ink-muted">বার পঠিত</span>
        </span>
        <span className="flex items-center gap-1.5 text-sm text-ink-muted">
          <ClockIcon className="h-4 w-4 text-brand" />
          {toBengaliDigits(article.readMinutes)} মিনিটে পড়ুন
        </span>
        </div>
        <ShareButtons title={article.title} compactOnDesktop />
      </div>
    </div>
  );
}
