"use client";
import { ColumnHeading } from './ColumnHeading';
import { useSiteData } from '@/components/providers/site-data';
import Link from 'next/link';


export function TopicPills() {
  const { topics } = useSiteData();
  return (
    <section>
      <ColumnHeading>বিষয়সমূহ</ColumnHeading>
      <ul className="mt-5 flex flex-wrap gap-2">
        {topics.map((t) => (
          <li key={t.label}>
            <Link
              href={`/news?topic=${encodeURIComponent(t.label)}`}
              className="block rounded-full border border-line px-3 py-1 text-sm text-ink-muted transition-colors duration-150 hover:border-brand hover:text-brand"
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
