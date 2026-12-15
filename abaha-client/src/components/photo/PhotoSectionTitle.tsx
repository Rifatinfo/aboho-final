import React from 'react';

type PhotoSectionTitleProps = { title: string; note?: string; dark?: boolean };

export function PhotoSectionTitle({ title, note, dark = false }: PhotoSectionTitleProps) {
  return (
    <div className={`mb-8 flex items-baseline justify-between gap-4 border-t pt-4 ${dark ? 'border-white/25' : 'border-ink'}`}>
      <h2 className={`font-display text-2xl font-bold md:text-3xl ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
      {note && <span className={`shrink-0 text-sm ${dark ? 'text-white/55' : 'text-ink-muted'}`}>{note}</span>}
    </div>
  );
}
