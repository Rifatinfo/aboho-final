import type React from 'react';
import Link from 'next/link';
import { CalendarIcon, MegaphoneIcon, UsersIcon } from 'lucide-react';
import { Breadcrumb, type Crumb } from '@/components/news/Breadcrumb';
import { ShareButtons } from '@/components/news/ShareButtons';
import { VerdictBadge } from './VerdictBadge';
import { NewsroomHeading } from './NewsroomHeading';
import { CaseStudyFields } from './CaseStudyFields';
import { MediaComparison } from './MediaComparison';
import { FactTeaserGrid } from './FactTeaserGrid';
import { KeyStats } from './KeyStats';
import { PlatformChart, VerdictTrendChart } from './FactCharts';
import { verdictDescriptions, verdictLabels, verdictOrder, type FactCheck } from '@/data/factcheck';
import { hasRichBody, RichBody } from '@/components/cms/RichBody';
import { InteractiveScript } from '@/components/cms/InteractiveScript';
import type { CmsBody, CmsInteractive } from '@/types/cms';
import { href } from '@/constants/routes';
import { factKinds, factSummary, type FactEntry, type FactTeaser } from '@/utils/factcheck';
import { toBengaliDigits } from '@/utils/bengali';

const verdictBorder = {
  true: 'border-verdict-true',
  false: 'border-verdict-false',
  misleading: 'border-verdict-misleading',
  partial: 'border-verdict-partial',
  unverified: 'border-verdict-unverified',
} as const;

/** What surrounds a CMS item; empty lists hide their blocks. */
export interface FactDetailExtras {
  blocks: CmsBody;
  latest: FactCheck[];
  related: FactTeaser[];
  /** The lead investigation, linked under reports. */
  investigation?: { id: string; title: string };
  /** The item's own animation (CMS → Interactive). */
  interactive?: CmsInteractive | null;
}

/** `/fact-check/[id]` — one newsroom layout for every kind, with kind-specific blocks in the main column. */
export function FactCheckDetail({ entry, crumbs, extras }: { entry: FactEntry; crumbs: Crumb[]; extras: FactDetailExtras }) {
  const { title, summary, date, image } = factSummary(entry);
  const label = factKinds[entry.kind].label;
  const byline = entry.kind === 'investigation' ? `${entry.item.researcher} · নেতৃত্বে ${entry.item.lead}` : 'আবহ ফ্যাক্টচেক দল';
  const latest = extras.latest.filter((c) => c.id !== entry.item.id).slice(0, 4);
  const { related, interactive } = extras;

  return (
    <div className={`w-full bg-white ${interactive ? 'theme-light-page' : ''}`}>
      <header className="border-b border-line">
        <div className="mx-auto max-w-site px-5 pb-8 pt-6">
          <Breadcrumb items={crumbs} />
          <div className="mt-6 max-w-[820px]">
            <p className="flex flex-wrap items-center gap-3">
              <span className="bg-brand px-2.5 py-1 text-xs font-bold text-white">{label}</span>
              {entry.kind === 'claim' && <VerdictBadge verdict={entry.item.verdict} />}
            </p>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.22] text-ink md:text-[42px]">{title}</h1>
            {entry.kind !== 'claim' && <p className="mt-4 text-lg leading-relaxed text-ink-muted">{summary}</p>}
          </div>
          <div className="mt-6 flex flex-col gap-4 border-t border-line pt-4 md:flex-row md:items-center md:justify-between">
            <p className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
              <span className="flex items-center gap-1.5"><UsersIcon className="h-4 w-4 text-brand" />{byline}</span>
              <span className="flex items-center gap-1.5"><CalendarIcon className="h-4 w-4 text-brand" />{date}</span>
            </p>
            <ShareButtons title={title} />
          </div>
        </div>
      </header>

      {/* An animated story reads in one centred column: its animation uses the space beside the text. */}
      <div className={`mx-auto grid gap-12 px-5 py-10 md:py-12 ${interactive ? 'max-w-[720px]' : 'max-w-site lg:grid-cols-[1fr_300px]'}`}>
        <article className="min-w-0">
          <figure>
            <img src={image} alt="" className="aspect-[16/9] w-full object-cover" />
            <figcaption className="mt-2 text-xs text-ink-faint">
              {entry.kind === 'claim' ? 'যে ছবি বা কনটেন্টের সূত্রে দাবিটি ছড়িয়েছে। ছবি: সংগৃহীত' : 'ছবি: আবহ'}
            </figcaption>
          </figure>
          <div className="mt-10 max-w-[680px]">
            <KindBody entry={entry} extras={extras} />
          </div>
          {interactive && <InteractiveScript interactive={interactive} />}
        </article>

        <aside className={`space-y-10 ${interactive ? '' : 'lg:sticky lg:top-6 lg:self-start'}`}>
          <section aria-label="রায়ের মানদণ্ড">
            <h2 className="border-b-2 border-brand pb-3 font-display text-xl font-bold text-ink">রায়ের মানদণ্ড</h2>
            <ul className="mt-4 space-y-4">
              {verdictOrder.map((v) => (
                <li key={v}>
                  <VerdictBadge verdict={v} />
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{verdictDescriptions[v]}</p>
                </li>
              ))}
            </ul>
          </section>
          {latest.length > 0 && (
            <section aria-label="সর্বশেষ ফ্যাক্ট চেক">
              <h2 className="border-b-2 border-brand pb-3 font-display text-xl font-bold text-ink">সর্বশেষ ফ্যাক্ট চেক</h2>
              <ul>
                {latest.map((c) => (
                  <li key={c.id} className="border-b border-line last:border-b-0">
                    <Link href={href.factCheck(c.id)} className="group block py-4">
                      <VerdictBadge verdict={c.verdict} />
                      <p className="mt-2 text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                        {c.headline}
                      </p>
                      <p className="mt-1 text-xs text-ink-faint">{c.date}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {entry.kind === 'analysis' && (
        <section aria-label="তথ্য ও পরিসংখ্যান" className="bg-brand py-14 md:py-16">
          <div className="mx-auto max-w-site px-5">
            <NewsroomHeading title="তথ্য ও পরিসংখ্যান" note="সূত্র: আবহ ফ্যাক্টচেক ডেস্ক" dark />
            <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
              <KeyStats />
              <figure>
                <figcaption className="mb-2 text-sm font-semibold text-white">কোন প্ল্যাটফর্মে কত ভুয়া তথ্য</figcaption>
                <PlatformChart />
              </figure>
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section aria-label="আরও যাচাই ও অনুসন্ধান" className="border-t border-line bg-canvas py-14 md:py-16">
          <div className="mx-auto max-w-site px-5">
            <NewsroomHeading title="আরও যাচাই ও অনুসন্ধান" />
            <FactTeaserGrid items={related} boxed />
          </div>
        </section>
      )}
    </div>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 mt-10 font-display text-2xl font-bold text-ink first:mt-0">{children}</h2>;
}

function Paragraphs({ body, blocks }: { body: string[]; blocks?: CmsBody }) {
  return (
    <div className="space-y-5 text-[17px] leading-[1.9] text-ink">
      {hasRichBody(blocks) ? <RichBody blocks={blocks} /> : body.map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
}

function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-l-4 border-brand bg-brand/5 px-5 py-4">
      <p className="text-xs font-bold text-brand">{title}</p>
      <div className="mt-1 text-[15px] leading-relaxed text-ink">{children}</div>
    </div>
  );
}

function BulletList({ items, numbered = false }: { items: string[]; numbered?: boolean }) {
  const List = numbered ? 'ol' : 'ul';
  return (
    <List className="space-y-2.5 text-[15px] leading-relaxed text-ink">
      {items.map((item, i) => (
        <li key={item} className="flex gap-3">
          {numbered ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-brand text-xs font-bold text-white">
              {toBengaliDigits(i + 1)}
            </span>
          ) : (
            <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-brand dark:bg-brand-tint" />
          )}
          <span>{item}</span>
        </li>
      ))}
    </List>
  );
}

function KindBody({ entry, extras }: { entry: FactEntry; extras: FactDetailExtras }) {
  const { blocks, investigation } = extras;
  switch (entry.kind) {
    case 'claim': {
      const c = entry.item;
      return (
        <>
          <div className="border-l-4 border-ink/20 bg-canvas px-5 py-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <MegaphoneIcon className="h-3.5 w-3.5" /> যে দাবি ছড়িয়েছে · {c.circulatedOn}
            </p>
            <p className="mt-2 text-lg italic leading-relaxed text-ink">“{c.claim}”</p>
          </div>

          <div className={`mt-8 border-2 bg-white p-5 md:p-6 ${verdictBorder[c.verdict]}`}>
            <p className="text-xs font-bold text-ink-muted">আবহের রায়</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <VerdictBadge verdict={c.verdict} size="lg" />
              <span className="text-sm text-ink-muted">{verdictDescriptions[c.verdict]}</span>
            </div>
            <p className="mt-4 font-display text-xl font-bold leading-snug text-ink">{c.headline}</p>
          </div>

          <SubHeading>যা পেয়েছি</SubHeading>
          <Paragraphs body={[c.evidence]} />

          <SubHeading>যাচাইয়ের সূত্র</SubHeading>
          <BulletList items={c.sources} numbered />

          <SubHeading>পদ্ধতি</SubHeading>
          <p className="text-[15px] leading-[1.85] text-ink-muted">
            প্রতিটি দাবি অন্তত দুটি স্বাধীন সূত্রে যাচাই করা হয়। নতুন তথ্য পেলে রায় হালনাগাদ করা হয় এবং পরিবর্তনের কথা এই পাতায় উল্লেখ
            করা হয়। কোনো তথ্য ভুল মনে হলে আমাদের জানান — সংশোধনের অনুরোধ আমরা গুরুত্বের সঙ্গে বিবেচনা করি।
          </p>
          <p className="mt-4 text-xs text-ink-faint">রায়: {verdictLabels[c.verdict]} · সর্বশেষ হালনাগাদ {c.date}</p>
        </>
      );
    }
    case 'investigation': {
      const inv = entry.item;
      return (
        <>
          <dl className="grid grid-cols-3 divide-x divide-line border-y border-line">
            {inv.stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse px-4 py-4 first:pl-0">
                <dt className="text-xs text-ink-muted">{s.label}</dt>
                <dd className="font-display text-4xl font-black text-brand">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8">
            <Paragraphs body={inv.body} blocks={blocks} />
          </div>
          <SubHeading>যেভাবে অনুসন্ধান করা হয়েছে</SubHeading>
          <BulletList items={inv.method} numbered />
          <div className="mt-8">
            <Callout title="অনুসন্ধান দল">
              {inv.researcher} · নেতৃত্বে {inv.lead}
            </Callout>
          </div>
        </>
      );
    }
    case 'media': {
      const r = entry.item;
      return (
        <>
          <Callout title="মূল পর্যবেক্ষণ">{r.finding}</Callout>
          <div className="mt-8">
            <Paragraphs body={r.body} blocks={blocks} />
          </div>
          <SubHeading>একই ঘটনা, ভিন্ন উপস্থাপন</SubHeading>
          <MediaComparison />
        </>
      );
    }
    case 'analysis': {
      const a = entry.item;
      return (
        <>
          <Paragraphs body={a.body} blocks={blocks} />
          <figure className="mt-8 border-l-4 border-brand bg-canvas p-5">
            <blockquote className="font-display text-xl font-semibold leading-snug text-ink">“{a.expert.quote}”</blockquote>
            <figcaption className="mt-3 text-sm">
              <span className="font-semibold text-ink">{a.expert.name}</span>
              <span className="text-ink-muted"> · {a.expert.role}</span>
            </figcaption>
          </figure>
          <SubHeading>মাসভিত্তিক যাচাইয়ের ফল</SubHeading>
          <figure className="border border-line p-5">
            <figcaption className="mb-1 text-xs text-ink-muted">জুন–অক্টোবর ২০২৬, দাবির সংখ্যা</figcaption>
            <VerdictTrendChart />
          </figure>
        </>
      );
    }
    case 'case': {
      const s = entry.item;
      return (
        <>
          <p className="font-display text-xl font-semibold leading-[1.7] text-ink">{s.context}</p>
          <div className="mt-8 border-y border-line py-8">
            <CaseStudyFields study={s} large />
          </div>
          <div className="mt-8">
            <Callout title="উপসংহার">{s.conclusion}</Callout>
          </div>
        </>
      );
    }
    case 'report': {
      const r = entry.item;
      return (
        <>
          <div className="bg-canvas p-5 md:p-6">
            <p className="mb-3 text-xs font-bold text-brand">মূল তথ্য</p>
            <BulletList items={r.findings} />
          </div>
          <div className="mt-8">
            <Paragraphs body={r.body} blocks={blocks} />
          </div>
          <p className="mt-8 border-t border-line pt-5 text-sm leading-relaxed text-ink-muted">
            এই অনুসন্ধানের নথি ও তথ্যসূত্র আবহের কাছে সংরক্ষিত আছে।{' '}
            {investigation && (
              <>
                আবহের আরেকটি অনুসন্ধান পড়ুন:{' '}
                <Link href={href.factCheck(investigation.id)} className="font-semibold text-brand hover:underline">
                  {investigation.title}
                </Link>
              </>
            )}
          </p>
        </>
      );
    }
  }
}
