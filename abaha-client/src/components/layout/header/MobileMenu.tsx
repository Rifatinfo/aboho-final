import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ChevronRightIcon, SearchIcon, XIcon } from 'lucide-react';
import { Logo } from './Logo';
import { useSiteData } from '@/components/providers/site-data';
import { useLatest } from '@/lib/use-latest';
import { CategoryAccordion } from './CategoryAccordion';
import { SocialLinks } from './SocialLinks';


type MobileMenuProps = { id: string; onClose: () => void };

const ease = [0.23, 1, 0.32, 1] as const;

export function MobileMenu({ id, onClose }: MobileMenuProps) {
  const site = useSiteData();
  const { topics } = site;
  const latest = useLatest(site.latest);
  const handleClose = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[100] lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="মেনু"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 1, transition: { duration: 0.28 } }}
    >
      <motion.div
        className="absolute inset-0 bg-ink/40 dark:bg-black/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={handleClose}
      />
      <motion.nav
        id={id}
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        exit={{ x: '-100%' }}
        transition={{ duration: 0.28, ease }}
        className="absolute inset-y-0 left-0 flex w-full max-w-[400px] flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-ink-line px-4 py-3">
          <Logo className="h-8" />
          <button
            type="button"
            onClick={handleClose}
            aria-label="মেনু বন্ধ করুন"
            className="relative z-10 -mr-1 flex h-11 w-11 touch-manipulation items-center justify-center rounded-md text-brand transition-colors duration-150 hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-8">
          <form action="/news" role="search" className="relative mt-4 block">
            <span className="sr-only">খুঁজুন</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              name="q"
              aria-label="খবর খুঁজুন"
              type="search"
              placeholder="খবর খুঁজুন…"
              className="w-full rounded-md border border-ink-line bg-brand-soft/50 py-3 pl-9 pr-3 text-[15px] text-ink placeholder:text-ink-muted focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </form>

          <section className="mt-6">
            <h2 className="text-sm font-semibold text-brand">প্রচ্ছদ</h2>
            <CategoryAccordion onNavigate={onClose} comfortable />
          </section>

          <section className="mt-7">
            <h2 className="text-sm font-semibold text-brand">বিষয়ভিত্তিক</h2>
            <ul className="mt-1 grid grid-cols-2 gap-x-4">
              {topics.map((t) => (
                <li key={t.label} className="border-b border-ink-line">
                  <a
                    href={t.href}
                    onClick={onClose}
                    className="flex items-center justify-between py-3 text-[15px] text-ink transition-colors duration-150 hover:text-brand"
                  >
                    <span className="truncate">{t.label}</span>
                    <ChevronRightIcon className="h-4 w-4 shrink-0 text-ink-muted/60" />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {latest.length > 0 && (
          <section className="mt-7">
            <h2 className="text-sm font-semibold text-brand">সর্বশেষ</h2>
            <ul className="mt-1 divide-y divide-ink-line">
              {latest.map((n) => (
                <li key={n.href ?? n.title}>
                  <a href={n.href ?? "#"} onClick={onClose} className="block py-3">
                    <span className="text-xs font-medium text-brand">{n.category} · {n.time}</span>
                    <p className="mt-0.5 text-[15px] font-semibold leading-snug text-ink">{n.title}</p>
                  </a>
                </li>
              ))}
            </ul>
          </section>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 bg-brand px-4 py-4 text-center">
          <span className="text-sm font-semibold text-white">আমাদের অনুসরণ করুন</span>
          <SocialLinks variant="onBrand" size="sm" />
        </div>
      </motion.nav>
    </motion.div>,
    document.body
  );
}
