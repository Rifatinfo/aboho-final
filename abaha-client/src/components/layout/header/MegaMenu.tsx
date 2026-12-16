"use client";
import { useSiteData } from '@/components/providers/site-data';
import { useLatest } from '@/lib/use-latest';
import { motion } from 'framer-motion';
import { SearchIcon } from 'lucide-react';
import { CategoryAccordion } from './CategoryAccordion';
import { SocialLinks } from './SocialLinks';


type MegaMenuProps = { id: string; onNavigate: () => void };

const ease = [0.23, 1, 0.32, 1] as const;

export function MegaMenu({ id, onNavigate }: MegaMenuProps) {
  const site = useSiteData();
  const { topics } = site;
  const latest = useLatest(site.latest);
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease }}
      className="absolute inset-x-0 top-full z-40 max-h-[calc(100svh-9rem)] overflow-y-auto overscroll-contain border-t border-ink-line bg-white shadow-[0_24px_48px_-16px_rgba(3,78,102,0.18)]"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-12 gap-10 px-6 py-10">
        {/* Search + categories */}
        <div className="col-span-3">
          <form action="/news" role="search" className="relative block">
            <span className="sr-only">খুঁজুন</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              name="q"
              aria-label="খবর খুঁজুন"
              type="search"
              placeholder="খবর খুঁজুন…"
              className="w-full rounded-md border border-ink-line bg-white py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </form>

          <h2 className="mt-8 text-sm font-semibold text-brand">প্রচ্ছদ</h2>
          <CategoryAccordion onNavigate={onNavigate} />
        </div>

        {/* Topics — the main focus */}
        <div className="col-span-6 border-x border-ink-line px-10">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-bold text-ink">বিষয়সমূহ</h2>
            <span className="text-sm text-ink-muted">{topics.length.toLocaleString('bn-BD')}টি বিভাগ</span>
          </div>
          <ul className="mt-5 grid grid-cols-3 gap-x-6">
            {topics.map((t) => (
              <li key={t.label} className="border-b border-ink-line/70">
                <a
                  href={t.href}
                  onClick={onNavigate}
                  className="block py-3 text-[16px] font-medium text-ink transition-colors duration-150 hover:text-brand"
                >
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Latest + socials */}
        <div className="col-span-3 flex flex-col">
          {latest.length > 0 && (
          <>
          <h2 className="text-sm font-semibold text-brand">সর্বশেষ</h2>
          <ul className="mt-3 divide-y divide-ink-line">
            {latest.map((n) => (
              <li key={n.href ?? n.title}>
                <a href={n.href ?? "#"} onClick={onNavigate} className="group flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-medium text-brand">{n.category}</span>
                    <p className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug text-ink group-hover:underline group-hover:decoration-brand/40 group-hover:underline-offset-4">
                      {n.title}
                    </p>
                    <span className="mt-1 block text-xs text-ink-muted">{n.time}</span>
                  </div>
                  {n.image && (
                    <div className="mt-0.5 h-16 w-20 shrink-0 overflow-hidden rounded-sm bg-ink-line">
                      <img
                        src={n.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
                      />
                    </div>
                  )}
                </a>
              </li>
            ))}
          </ul>
          </>
          )}

          <div className="mt-auto pt-6">
            <h2 className="text-sm font-semibold text-brand">আমাদের অনুসরণ করুন</h2>
            <div className="mt-3">
              <SocialLinks />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
