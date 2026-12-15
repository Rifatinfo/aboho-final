"use client";

import { useState, useSyncExternalStore } from 'react';
import { CheckIcon, LinkIcon } from 'lucide-react';
import { SocialIcon } from '@/components/layout/header/SocialLinks';

const subscribe = () => () => {};

export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = useSyncExternalStore(subscribe, () => window.location.href, () => '');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const btn =
    'flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white transition-colors duration-150 hover:bg-brand-strong focus-visible:outline-offset-2';

  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="ফেসবুকে শেয়ার করুন"
        className={btn}
      >
        <SocialIcon id="facebook" />
      </a>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="এক্স-এ শেয়ার করুন"
        className={btn}
      >
        <SocialIcon id="x" />
      </a>
      <button type="button" onClick={copy} aria-label="লিংক কপি করুন" className={btn}>
        {copied ? <CheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
      </button>
      <span role="status" className={`text-xs text-brand ${copied ? '' : 'sr-only'}`}>
        {copied ? 'লিংক কপি হয়েছে' : ''}
      </span>
    </div>
  );
}

