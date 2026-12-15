"use client";

import { useSiteData } from "@/components/providers/site-data";
import type { SocialId } from "@/constants/navigation";

/** size sm: 28px circles (mobile menu); md: 34px (mega menu, footer). */
type SocialLinksProps = { variant?: 'light' | 'onBrand'; size?: 'sm' | 'md' };

export function SocialLinks({ variant = 'light', size = 'md' }: SocialLinksProps) {
  const { socials } = useSiteData();
  // 34px circles with 6px gaps keep all six networks on one row in the mega menu and footer columns (~236px).
  const base =
    `flex ${size === 'sm' ? 'h-7 w-7 [&_svg]:h-3.5 [&_svg]:w-3.5' : 'h-[34px] w-[34px]'} items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2`;
  const tone =
    variant === 'light'
      ? 'bg-brand text-white hover:bg-brand-dark focus-visible:ring-brand'
      : 'theme-light bg-white text-brand hover:bg-brand-soft focus-visible:ring-white focus-visible:ring-offset-brand';

  return (
    <ul className={`flex flex-wrap items-center justify-center ${size === 'sm' ? 'gap-2' : 'gap-1.5'}`}>
      {socials.map((s) => (
        <li key={s.id}>
          <a href={s.href} aria-label={s.label} title={s.label} className={`${base} ${tone}`}>
            <SocialIcon id={s.id} />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function SocialIcon({ id }: { id: SocialId }) {
  const cls = 'h-[18px] w-[18px]';
  switch (id) {
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="currentColor" aria-hidden="true">
          <path d="M14 8h2.2V4.6c-.4-.1-1.6-.2-3-.2-3 0-4.7 1.8-4.7 5v2.4H5.4V15h3.1v8h3.7v-8h3.1l.5-3.2h-3.6V9.7c0-.9.3-1.7 1.8-1.7Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="currentColor" aria-hidden="true">
          <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452z" />
        </svg>
      );
  }
}
