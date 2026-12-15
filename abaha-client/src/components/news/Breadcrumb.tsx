
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';

export type Crumb = { label: string; to?: string };

export function Breadcrumb({ items, dark = false }: { items: Crumb[]; dark?: boolean }) {
  return (
    <nav aria-label="ব্রেডক্রাম্ব">
      <ol className={`flex flex-wrap items-center gap-1.5 text-sm ${dark ? 'text-white/60' : 'text-ink-muted'}`}>
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {item.to ? (
              <Link
                href={item.to}
                className={`transition-colors duration-150 ${dark ? 'hover:text-white' : 'hover:text-brand'}`}
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={`line-clamp-1 ${dark ? 'text-white' : 'text-ink'}`}>
                {item.label}
              </span>
            )}
            {i < items.length - 1 && (
              <ChevronRightIcon className={`h-3.5 w-3.5 shrink-0 ${dark ? 'text-white/40' : 'text-ink-faint'}`} />
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
