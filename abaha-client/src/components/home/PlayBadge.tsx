import React from 'react';

type PlayBadgeProps = { size?: 'sm' | 'lg' };

export function PlayBadge({ size = 'sm' }: PlayBadgeProps) {
  const dims = size === 'lg' ? 'h-12 w-10 lg:h-14 lg:w-12' : 'h-6 w-5';
  return (
    <svg
      viewBox="0 0 12 14"
      aria-hidden="true"
      className={`${dims} text-brand-accent drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform duration-200 ease-out group-hover:scale-110`}
      fill="currentColor"
    >
      <path d="M0 0l12 7-12 7z" />
    </svg>
  );
}