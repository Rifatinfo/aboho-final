"use client";

import React from 'react';
import { motion } from 'framer-motion';
import type { NewsTab } from '../../types/article';

type NewsTabsProps = {
  tabs: NewsTab[];
  activeId: string;
  onChange: (id: string) => void;
};

export function NewsTabs({ tabs, activeId, onChange }: NewsTabsProps) {
  return (
    <div className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <div role="tablist" aria-label="খবরের ধরন" className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`relative whitespace-nowrap px-4 py-3 text-[15px] transition-colors duration-150 ${
                active ? 'font-semibold text-brand' : 'text-ink-muted hover:text-brand'
              }`}
            >
              {tab.label}
              {active && (
                <motion.span
                  layoutId="news-tab-underline"
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute inset-x-3 -bottom-px h-0.5 bg-brand dark:bg-brand-tint"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

