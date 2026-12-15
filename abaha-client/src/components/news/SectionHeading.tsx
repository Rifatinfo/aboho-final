import React from 'react';
import { ArrowRightIcon } from 'lucide-react';

type SectionHeadingProps = {
  title: string;
  dark?: boolean;
  action?: React.ReactNode;
};

export function SectionHeading({ title, dark = false, action }: SectionHeadingProps) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <h2 className={`flex items-center gap-2 font-display text-2xl font-extrabold md:text-[28px] ${dark ? 'text-white' : 'text-brand'}`}>
        <span aria-hidden="true" className="text-sm">▶</span>
        {title}
      </h2>
      {action ?? (
        <a
          href="#"
          className={`flex items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150 ${
            dark ? 'text-white/80 hover:text-white' : 'text-ink-muted hover:text-brand'
          }`}
        >
          সব দেখুন <ArrowRightIcon className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}
