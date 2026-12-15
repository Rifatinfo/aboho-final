import React from 'react';

type JournalHeadingProps = { title: string; note?: string; dark?: boolean };

export function JournalHeading({ title, note, dark = false }: JournalHeadingProps) {
  return (
    <div className={`mb-8 border-b-4 border-double pb-3 ${dark ? 'border-white/40' : 'border-ink'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={`font-display text-[26px] font-bold md:text-3xl ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
        {note && <span className={`shrink-0 text-sm ${dark ? 'text-white/60' : 'text-ink-muted'}`}>{note}</span>}
      </div>
    </div>
  );
}
