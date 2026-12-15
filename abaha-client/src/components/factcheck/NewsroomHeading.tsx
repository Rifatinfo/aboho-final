import React from 'react';

type NewsroomHeadingProps = { title: string; note?: string; dark?: boolean };

export function NewsroomHeading({ title, note, dark = false }: NewsroomHeadingProps) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <h2 className={`flex items-center gap-3 font-display text-2xl font-bold md:text-[28px] ${dark ? 'text-white' : 'text-ink'}`}>
        <span aria-hidden="true" className={`h-6 w-1.5 ${dark ? 'bg-brand-accent' : 'bg-brand dark:bg-brand-tint'}`} />
        {title}
      </h2>
      {note && <span className={`shrink-0 text-xs ${dark ? 'text-white/60' : 'text-ink-muted'}`}>{note}</span>}
    </div>
  );
}
