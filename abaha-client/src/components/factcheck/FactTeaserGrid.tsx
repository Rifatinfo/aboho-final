import Link from 'next/link';
import { href } from '@/constants/routes';
import type { FactTeaser } from '@/utils/factcheck';

type FactTeaserGridProps = { items: FactTeaser[]; /** white cards on a tinted band */ boxed?: boolean };

/** Three-up image cards for media reports, investigative reports and "আরও পড়ুন". */
export function FactTeaserGrid({ items, boxed = false }: FactTeaserGridProps) {
  return (
    <ul className="grid gap-8 md:grid-cols-3">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={href.factCheck(r.id)} className={`group flex h-full flex-col ${boxed ? 'bg-white' : ''}`}>
            <div className="overflow-hidden">
              <img
                src={r.image}
                alt=""
                loading="lazy"
                className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <div className={`flex flex-1 flex-col ${boxed ? 'p-5' : 'pt-3'}`}>
              <span className="text-xs font-semibold text-brand">{r.label}</span>
              <h3 className="mt-1 font-display text-lg font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                {r.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{r.summary}</p>
              <span className="mt-auto pt-3 text-xs text-ink-faint">{r.date}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
