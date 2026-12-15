import Link from 'next/link';
import { tabHref } from '@/constants/routes';

export type SubNavTab = { id: string; label: string };

type SubNavProps = {
  tabs: SubNavTab[];
  activeId: string;
  /** Listing path, e.g. "/photo"; each tab links to `${basePath}?${param}=${id}`. */
  basePath: string;
  param?: string;
  label: string;
  /** underline = photo magazine, rule = journal, boxed = newsroom */
  variant?: 'underline' | 'rule' | 'boxed';
  dark?: boolean;
};

/**
 * Section tabs as real links, so every tab has a shareable URL and the page
 * renders on the server. `scroll={false}` keeps the reader's place when switching.
 */
export function SubNav({ tabs, activeId, basePath, param = 'tab', label, variant = 'underline', dark = false }: SubNavProps) {
  return (
    <nav aria-label={label} className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className={`flex min-w-max ${variant === 'boxed' ? 'gap-0 border border-line' : 'gap-6 md:gap-8'}`}>
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          const link = tabHref(basePath, param, tab.id);

          if (variant === 'boxed') {
            return (
              <li key={tab.id} className="border-r border-line last:border-r-0">
                <Link
                  href={link}
                  scroll={false}
                  aria-current={active ? 'page' : undefined}
                  className={`block whitespace-nowrap px-4 py-2.5 text-sm transition-colors duration-150 ${
                    active ? 'bg-brand font-semibold text-white' : 'bg-white text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {tab.label}
                </Link>
              </li>
            );
          }

          const base = dark ? 'text-white/65 hover:text-white' : 'text-ink-muted hover:text-ink';
          const on = dark ? 'text-white' : 'text-ink';
          return (
            <li key={tab.id}>
              <Link
                href={link}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={`relative block whitespace-nowrap pb-3 pt-1 transition-colors duration-150 ${
                  variant === 'rule' ? 'text-base' : 'text-[15px]'
                } ${active ? `font-semibold ${on}` : base}`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 ${
                      variant === 'rule' ? 'h-[3px] bg-foreground' : `h-0.5 ${dark ? 'bg-brand-accent' : 'bg-brand dark:bg-brand-tint'}`
                    }`}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
