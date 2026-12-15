"use client";

import React, { useState } from 'react';
import { MessageCircleIcon } from 'lucide-react';
import { CommentForm } from './CommentForm';
import { CommentItem } from './CommentItem';
import { seedComments } from '../../../data/comments';
import { toBengaliDigits } from '../../../utils/bengali';
import type { Comment } from '../../../types/comment';

type SortMode = 'latest' | 'top';

export function CommentSection() {
  const [comments, setComments] = useState<Comment[]>(seedComments);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortMode>('latest');

  const total = comments.reduce((n, c) => n + 1 + c.replies.length, 0);
  const sorted = sort === 'top' ? [...comments].sort((a, b) => b.likes - a.likes) : comments;

  const add = (name: string, text: string) =>
    setComments((list) => [{ id: `c${Date.now()}`, author: name, time: 'এইমাত্র', text, likes: 0, replies: [] }, ...list]);

  const reply = (parentId: string, name: string, text: string) =>
    setComments((list) =>
      list.map((c) =>
        c.id === parentId
          ? { ...c, replies: [...c.replies, { id: `r${Date.now()}`, author: name, time: 'এইমাত্র', text, likes: 0, replies: [] }] }
          : c,
      ),
    );

  const like = (id: string) => {
    const wasLiked = likedIds.has(id);
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(id);
      else next.add(id);
      return next;
    });
    const bump = (c: Comment): Comment =>
      c.id === id ? { ...c, likes: c.likes + (wasLiked ? -1 : 1) } : { ...c, replies: c.replies.map(bump) };
    setComments((list) => list.map(bump));
  };

  return (
    <section aria-labelledby="comments-heading" className="mt-12">
      <div className="flex items-end justify-between border-b-2 border-brand pb-3">
        <h2 id="comments-heading" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
          মন্তব্য
          <span className="text-base font-semibold text-ink-muted">({toBengaliDigits(total)})</span>
        </h2>
        <div role="group" aria-label="মন্তব্য সাজান" className="flex gap-3 text-sm">
          {(
            [
              ['latest', 'সর্বশেষ'],
              ['top', 'জনপ্রিয়'],
            ] as [SortMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={sort === id}
              onClick={() => setSort(id)}
              className={`transition-colors duration-150 ${sort === id ? 'font-semibold text-brand' : 'text-ink-muted hover:text-brand'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <CommentForm onSubmit={add} />
        <p className="mt-2 text-xs text-ink-faint">
          মন্তব্য প্রকাশের আগে আবহের মন্তব্য নীতিমালা মেনে চলুন। আপত্তিকর মন্তব্য সরিয়ে দেওয়া হবে।
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="mt-8 flex flex-col items-center py-10 text-center text-ink-muted">
          <MessageCircleIcon className="h-8 w-8 text-ink-faint" />
          <p className="mt-2 text-sm">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি আপনিই করুন।</p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line">
          {sorted.map((c) => (
            <li key={c.id} className="py-5 first:pt-0">
              <CommentItem comment={c} likedIds={likedIds} onLike={like} onReply={reply} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

