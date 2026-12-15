import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { toBengaliDigits } from '@/utils/bengali';

type PagePaginationProps = {
  page: number;
  totalPages: number;
  /** URL for a page number, e.g. (p) => `/photo?page=${p}#stories`. */
  hrefFor: (page: number) => string;
  label?: string;
};

/** Numbered page links (server-rendered, each page has its own URL). Hidden when there is one page. */
export function PagePagination({ page, totalPages, hrefFor, label = 'পাতা' }: PagePaginationProps) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const step = 'flex h-10 items-center gap-1.5 border px-4 text-sm font-semibold transition-colors duration-150';
  const enabled = `${step} border-line text-ink hover:border-brand hover:text-brand`;
  const disabled = `${step} border-line text-ink-faint/60 cursor-not-allowed`;

  return (
    <nav aria-label={label} className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={enabled}>
          <ChevronLeftIcon className="h-4 w-4" /> আগের
        </Link>
      ) : (
        <span aria-disabled="true" className={disabled}>
          <ChevronLeftIcon className="h-4 w-4" /> আগের
        </span>
      )}

      <ol className="flex gap-2">
        {pages.map((p) => (
          <li key={p}>
            <Link
              href={hrefFor(p)}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`${toBengaliDigits(p)} নম্বর পাতা`}
              className={`flex h-10 w-10 items-center justify-center border text-sm font-semibold transition-colors duration-150 ${
                p === page ? 'border-ink bg-ink text-white' : 'border-line text-ink hover:border-brand hover:text-brand'
              }`}
            >
              {toBengaliDigits(p)}
            </Link>
          </li>
        ))}
      </ol>

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} rel="next" className={enabled}>
          পরের <ChevronRightIcon className="h-4 w-4" />
        </Link>
      ) : (
        <span aria-disabled="true" className={disabled}>
          পরের <ChevronRightIcon className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
