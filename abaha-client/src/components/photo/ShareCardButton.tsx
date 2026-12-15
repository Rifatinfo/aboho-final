'use client';

import { useState } from 'react';
import { CheckIcon, Share2Icon } from 'lucide-react';
import { shareOrCopy } from '@/utils/share';

/** Shares a specific page (not the one being viewed), e.g. a photocard from the listing grid. */
export function ShareCardButton({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    if ((await shareOrCopy(title, path)) === 'copied') {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label="ফটোকার্ড শেয়ার করুন"
      className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
    >
      {copied ? <CheckIcon className="h-4 w-4" /> : <Share2Icon className="h-4 w-4" />}
      <span role="status">{copied ? 'লিংক কপি হয়েছে' : 'শেয়ার'}</span>
    </button>
  );
}
