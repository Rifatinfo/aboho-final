'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, ChevronDownIcon, MegaphoneIcon } from 'lucide-react';

import { href } from '@/constants/routes';
import type { FactCheck } from '@/data/factcheck';
import { VerdictBadge } from './VerdictBadge';

export function FactCheckCard({ check, featured = false }: { check: FactCheck; featured?: boolean }) {
  const [open, setOpen] = useState(false);
  const link = href.factCheck(check.id);
  const sourcesId = `${check.id}-sources`;

  return (
    <article className={`grid border border-line bg-white transition-colors duration-150 hover:border-ink/30 ${featured ? 'md:grid-cols-[1fr_1.15fr]' : ''}`}>
      {featured && (
        <Link href={link} tabIndex={-1} aria-hidden="true" className="block overflow-hidden">
          <img src={check.image} alt="" className="h-full min-h-[220px] w-full object-cover" />
        </Link>
      )}
      <div className="flex flex-col p-5 md:p-6">
        <div className="border-l-4 border-ink/20 bg-canvas px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <MegaphoneIcon className="h-3.5 w-3.5" /> দাবি · {check.circulatedOn}
          </p>
          <p className="mt-1 text-[15px] italic leading-relaxed text-ink">“{check.claim}”</p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <VerdictBadge verdict={check.verdict} size={featured ? 'lg' : 'sm'} />
          <span className="text-xs text-ink-faint">{check.date}</span>
        </div>

        <h3 className={`mt-3 font-display font-bold leading-snug text-ink ${featured ? 'text-2xl md:text-[28px]' : 'text-lg'}`}>
          <Link href={link} className="transition-colors duration-150 hover:text-brand">
            {check.headline}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{check.evidence}</p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={sourcesId}
            className="flex items-center gap-1 text-xs font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
          >
            যাচাইয়ের সূত্র ({check.sources.length})
            <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>
          <Link href={link} className="flex items-center gap-1 text-xs font-semibold text-ink-muted transition-colors duration-150 hover:text-brand">
            বিস্তারিত <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
        {open && (
          <ul id={sourcesId} className="mt-2 space-y-1 border-t border-line pt-2 text-xs text-ink-muted">
            {check.sources.map((s) => (
              <li key={s} className="flex gap-2">
                <span aria-hidden="true" className="text-brand">—</span>
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
