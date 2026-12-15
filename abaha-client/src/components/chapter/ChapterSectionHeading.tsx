import React from 'react';

type ChapterSectionHeadingProps = { title: string; note?: string; dark?: boolean };

export function ChapterSectionHeading({ title, note, dark = false }: ChapterSectionHeadingProps) {
  return (
    <div className="mb-8 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
      <h2 className={`font-display text-3xl font-black md:text-4xl ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
      {note && <p className={`text-sm ${dark ? 'text-white/60' : 'text-ink-muted'}`}>{note}</p>}
    </div>
  );
}
