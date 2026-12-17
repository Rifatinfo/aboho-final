"use client";

import { useState, useSyncExternalStore } from 'react';
import { CheckIcon, LinkIcon } from 'lucide-react';
import { SocialIcon } from '@/components/layout/header/SocialLinks';
import { useSiteData } from '@/components/providers/site-data';
import type { SocialId } from '@/constants/navigation';

const subscribe = () => () => {};

/** Networks that take a link to share. The others (YouTube, Instagram, TikTok) have no share URL. */
const SHARE_URL: Partial<Record<SocialId, (url: string, title: string) => string>> = {
  facebook: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  x: (url, title) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  linkedin: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
};

const NAMES: Record<SocialId, string> = {
  facebook: 'ফেসবুক',
  youtube: 'ইউটিউব',
  x: 'এক্স',
  instagram: 'ইনস্টাগ্রাম',
  tiktok: 'টিকটক',
  linkedin: 'লিংকডইন',
};

const ORDER: SocialId[] = ['facebook', 'youtube', 'x', 'instagram', 'tiktok', 'linkedin'];

const hasLink = (href: string | undefined): href is string => Boolean(href && href !== '#');

/**
 * All of the site's social networks. Facebook, X and LinkedIn share this page;
 * YouTube, Instagram and TikTok open আবহ's profile there (Admin → Menus → Social),
 * or, until a profile link is set, open the device's share sheet / copy the link.
 */
/** Shown on every screen size when `compactOnDesktop` is set; the rest only below md. */
const CORE: SocialId[] = ['facebook', 'x'];

/**
 * `compactOnDesktop`: from md up only Facebook, X and copy-link show (for tight
 * rows); phones still get every network.
 */
export function ShareButtons({ title, compactOnDesktop = false }: { title: string; compactOnDesktop?: boolean }) {
  const { socials } = useSiteData();
  const [copied, setCopied] = useState(false);
  const url = useSyncExternalStore(subscribe, () => window.location.href, () => '');
  const profile = (id: SocialId) => socials.find((s) => s.id === id)?.href;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  /** The native share sheet (lists Instagram, TikTok… on phones); copying the link where there is none. */
  const shareNative = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await copy();
  };

  const base =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 bg-brand text-white transition-colors duration-150 hover:bg-brand-strong focus-visible:outline-offset-2';

  return (
    // 32px circles with 6px gaps keep all seven on one line on a 320px phone.
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {ORDER.map((id) => {
        const btn = compactOnDesktop && !CORE.includes(id) ? `${base} md:hidden` : base;
        const share = SHARE_URL[id];
        if (share) {
          const label = `${NAMES[id]}-এ শেয়ার করুন`;
          return (
            <a key={id} href={share(url, title)} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={btn}>
              <SocialIcon id={id} />
            </a>
          );
        }
        const href = profile(id);
        if (hasLink(href)) {
          const label = `${NAMES[id]}-এ আবহ`;
          return (
            <a key={id} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={btn}>
              <SocialIcon id={id} />
            </a>
          );
        }
        const label = `${NAMES[id]}-এ শেয়ার করুন`;
        return (
          <button key={id} type="button" onClick={shareNative} aria-label={label} title={label} className={btn}>
            <SocialIcon id={id} />
          </button>
        );
      })}
      <button type="button" onClick={copy} aria-label="লিংক কপি করুন" title="লিংক কপি করুন" className={base}>
        {copied ? <CheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
      </button>
      <span role="status" className={`text-xs text-brand ${copied ? '' : 'sr-only'}`}>
        {copied ? 'লিংক কপি হয়েছে' : ''}
      </span>
    </div>
  );
}
