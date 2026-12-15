import React, { useState } from 'react';
import { MessageSquareIcon, ThumbsUpIcon } from 'lucide-react';
import { CommentForm } from './CommentForm';
import { toBengaliDigits } from '../../../utils/bengali';
import type { Comment } from '../../../types/comment';

type CommentItemProps = {
  comment: Comment;
  likedIds: Set<string>;
  onLike: (id: string) => void;
  onReply?: (parentId: string, name: string, text: string) => void;
};

export function CommentItem({ comment, likedIds, onLike, onReply }: CommentItemProps) {
  const [replying, setReplying] = useState(false);
  const liked = likedIds.has(comment.id);
  const isStaff = comment.author === 'আবহ ডেস্ক';

  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          isStaff ? 'bg-brand text-white' : 'bg-canvas text-brand'
        }`}
      >
        {comment.author.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm">
          <span className="font-semibold text-ink">{comment.author}</span>
          {isStaff && <span className="bg-brand/10 px-1.5 py-0.5 text-[11px] font-semibold text-brand">আবহ</span>}
          <span className="text-xs text-ink-faint">{comment.time}</span>
        </p>
        <p className="mt-1 text-[15px] leading-relaxed text-ink">{comment.text}</p>

        <div className="mt-2 flex items-center gap-4">
          <button
            type="button"
            onClick={() => onLike(comment.id)}
            aria-pressed={liked}
            className={`flex items-center gap-1.5 text-xs transition-colors duration-150 ${
              liked ? 'font-semibold text-brand' : 'text-ink-muted hover:text-brand'
            }`}
          >
            <ThumbsUpIcon className={`h-3.5 w-3.5 ${liked ? 'fill-brand' : ''}`} />
            {toBengaliDigits(comment.likes)}
          </button>
          {onReply && (
            <button
              type="button"
              onClick={() => setReplying((r) => !r)}
              aria-expanded={replying}
              className="flex items-center gap-1.5 text-xs text-ink-muted transition-colors duration-150 hover:text-brand"
            >
              <MessageSquareIcon className="h-3.5 w-3.5" /> উত্তর দিন
            </button>
          )}
        </div>

        {replying && onReply && (
          <div className="mt-3">
            <CommentForm
              autoFocus
              submitLabel="উত্তর দিন"
              placeholder={`${comment.author}-কে উত্তর দিন...`}
              onCancel={() => setReplying(false)}
              onSubmit={(name, text) => {
                onReply(comment.id, name, text);
                setReplying(false);
              }}
            />
          </div>
        )}

        {comment.replies.length > 0 && (
          <ul className="mt-4 space-y-4 border-l-2 border-line pl-4">
            {comment.replies.map((r) => (
              <li key={r.id}>
                <CommentItem comment={r} likedIds={likedIds} onLike={onLike} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
