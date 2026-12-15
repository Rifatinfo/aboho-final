'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ROUTES, tabHref } from '@/constants/routes';
import type { VideoTab } from '@/types/video';

type VideoCategoryNavProps = { tabs: VideoTab[]; activeId: string };

export function VideoCategoryNav({ tabs, activeId }: VideoCategoryNavProps) {
  return (
    <nav aria-label="ভিডিওর ধরন" className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className="flex min-w-max gap-1.5">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <li key={tab.id}>
              <Link
                href={tabHref(ROUTES.VIDEO, 'cat', tab.id)}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={`relative block whitespace-nowrap rounded-full px-4 py-2 text-[15px] transition-colors duration-150 ${
                  active ? 'font-semibold text-night' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="video-tab-pill"
                    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    className="theme-light absolute inset-0 rounded-full bg-white"
                  />
                )}
                <span className="relative">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
