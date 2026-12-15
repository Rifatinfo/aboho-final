import React from 'react';
import { AuthorAvatar } from './AuthorAvatar';
import { getAuthor } from '../../data/opinion';
import { toBengaliDigits } from '../../utils/bengali';
import type { Opinion } from '../../data/opinion';

type OpinionBylineProps = { opinion: Opinion; showDesignation?: boolean; size?: 'sm' | 'md'; light?: boolean };

export function OpinionByline({ opinion, showDesignation = false, size = 'sm', light = false }: OpinionBylineProps) {
  const author = opinion.author ?? getAuthor(opinion.authorId);
  return (
    <div className={`flex items-center gap-3 ${light ? '[&>span]:bg-white/95' : ''}`}>
      <AuthorAvatar author={author} size={size} />
      <div className="min-w-0 text-sm">
        <p className={`font-semibold ${light ? 'text-white' : 'text-ink'}`}>{author.name}</p>
        {showDesignation && <p className={`truncate text-xs ${light ? 'text-white' : 'text-ink-muted'}`}>{author.designation}</p>}
        <p className={`text-xs ${light ? 'text-white' : 'text-ink-faint'}`}>
          {opinion.date} · {toBengaliDigits(opinion.readMinutes)} মিনিটের পাঠ
        </p>
      </div>
    </div>
  );
}
