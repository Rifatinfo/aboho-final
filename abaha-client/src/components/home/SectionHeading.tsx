import React from 'react';
import { ArrowRightIcon } from 'lucide-react';

type SectionHeadingProps = {
  title: string;
  tone?: 'light' | 'dark';
  href?: string;
  id?: string;
};

export function SectionHeading({ title, tone = 'light', href = '#', id }: SectionHeadingProps) {
  const onDark = tone === 'dark';
  return (
    <div className="mb-6 flex items-end justify-between gap-4 lg:mb-8">
      {/* lg:leading-8: Tailwind v4's text-2xl line-height is a ratio, so at 28px it would grow past the design's fixed 32px. */}
      <h2 id={id} className={`flex items-center gap-2.5 text-2xl font-bold lg:text-[28px] lg:leading-8 ${onDark ? 'text-white' : 'text-brand'}`}>
        <svg viewBox="0 0 12 14" className={`h-3.5 w-3 ${onDark ? 'text-white' : 'text-brand'}`} fill="currentColor" aria-hidden="true">
          <path d="M0 0l12 7-12 7z" />
        </svg>
        {title}
      </h2>
      <a
        href={href}
        className={`group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors duration-150 ${
          onDark ? 'text-white/80 hover:text-white' : 'text-ink-muted hover:text-brand'
        }`}
      >
        সব দেখুন
        <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
      </a>
    </div>
  );
}