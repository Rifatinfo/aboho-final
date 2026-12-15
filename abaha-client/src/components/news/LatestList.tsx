"use client";

import { PlayBadge } from '@/components/home/PlayBadge';
import  { useState } from 'react';

import { PlusIcon } from 'lucide-react';
import type { Article } from '../../types/article';
import Link from 'next/link';


const PAGE_SIZE = 6;

export function LatestList({ articles }: { articles: Article[] }) {
  const [visible, setVisible] = useState(PAGE_SIZE);

  if (articles.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">এই বিভাগে আপাতত আর কোনো লেখা নেই।</p>;
  }

  return (
    <div>
      <ul>
        {articles.slice(0, visible).map((a) => (
          <li key={a.id} className="border-b border-line last:border-b-0">
            <Link href={`/news/${a.id}`} className="group flex items-start gap-5 py-5">
              <div className="min-w-0 flex-1">
                <p className="text-xs">
                  <span className="font-semibold text-brand">{a.category}</span>
                  <span className="text-ink-muted"> · {a.format}</span>
                </p>
                <h3 className="mt-1 text-lg font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                  {a.title}
                </h3>
                <p className="mt-1.5 hidden text-sm leading-relaxed text-ink-muted sm:block">{a.deck}</p>
                <p className="mt-2 text-xs text-ink-faint">
                  {a.author} · {a.time}
                </p>
              </div>
              <div className="relative h-24 w-32 shrink-0 overflow-hidden sm:h-[136px] sm:w-[184px]">
                <img src={a.image} alt="" className="h-full w-full object-cover" />
                {a.format === 'ভিডিও সংবাদ' && (
                  <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge />
            </span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {visible < articles.length && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
            className="inline-flex items-center gap-2 bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-dark"
          >
            <PlusIcon className="h-4 w-4" /> আরো পড়ুন
          </button>
        </div>
      )}
    </div>
  );
}

