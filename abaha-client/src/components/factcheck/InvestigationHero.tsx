import Link from 'next/link';
import { ArrowRightIcon, CalendarIcon, UsersIcon } from 'lucide-react';
import { investigationHero } from '@/data/factcheck';
import { href } from '@/constants/routes';

export function InvestigationHero({ investigation: inv = investigationHero }: { investigation?: typeof investigationHero }) {
  const link = href.factCheck(inv.id);
  return (
    <section aria-label={inv.label} className="grid border border-ink/15 bg-white lg:grid-cols-[1.25fr_1fr]">
      <Link href={link} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden">
        <img src={inv.image} alt="" className="aspect-[16/10] h-full w-full object-cover" />
        <span className="absolute left-0 top-5 bg-brand px-3 py-1.5 text-xs font-bold text-white">{inv.label}</span>
      </Link>
      <div className="flex flex-col p-6 md:p-8">
        <h2 className="font-display text-3xl font-extrabold leading-[1.2] text-ink md:text-[38px]">
          <Link href={link} className="transition-colors duration-150 hover:text-brand">
            {inv.title}
          </Link>
        </h2>
        <p className="mt-4 text-[15px] leading-[1.8] text-ink-muted">{inv.summary}</p>

        <dl className="mt-6 grid grid-cols-3 divide-x divide-line border-y border-line">
          {inv.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse px-3 py-3 first:pl-0">
              <dt className="text-xs text-ink-muted">{s.label}</dt>
              <dd className="font-display text-2xl font-bold text-brand">{s.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 space-y-1.5 text-sm text-ink-muted">
          <p className="flex items-center gap-2"><UsersIcon className="h-4 w-4 text-brand" />{inv.researcher} · নেতৃত্বে {inv.lead}</p>
          <p className="flex items-center gap-2"><CalendarIcon className="h-4 w-4 text-brand" />{inv.date}</p>
        </div>

        <Link
          href={link}
          className="mt-6 inline-flex w-fit items-center gap-2 bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-dark lg:mt-auto"
        >
          অনুসন্ধানটি পড়ুন <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
