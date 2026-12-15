import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { JournalHeading } from './JournalHeading';
import { OpinionByline } from './OpinionByline';
import { OpinionQuoteGrid } from './OpinionQuoteGrid';
import { OpinionList } from './OpinionList';
import { AuthorAvatar } from './AuthorAvatar';
import { houseEditorial, opinions, type Author, type Opinion } from '@/data/opinion';
import { columnists } from '@/utils/opinion';
import { href } from '@/constants/routes';

/** The opinion sections' content from the CMS. */
export interface OpinionSectionsData {
  special: Opinion[];
  popular: Opinion[];
  recent: Opinion[];
  editorial?: typeof houseEditorial;
  /** Columnists with the title of their latest piece. */
  columnists: (Author & { latestTitle?: string })[];
}

const withTag = (tag: 'special' | 'popular' | 'column' | 'recent') => opinions.filter((o) => o.tags.includes(tag));

export function OpinionSections({ data }: { data?: OpinionSectionsData }) {
  const [lead, ...supporting] = data ? data.special : withTag('special');
  const popular = data ? data.popular : withTag('popular');
  const recent = data ? data.recent : withTag('recent');
  const editorial = data ? data.editorial : houseEditorial;
  const writers: (Author & { latestTitle?: string })[] = data
    ? data.columnists
    : columnists.map((a) => ({ ...a, latestTitle: opinions.find((o) => o.authorId === a.id)?.title }));

  return (
    <>
      {lead && <section aria-label="বিশেষ মতামত" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
        <JournalHeading title="বিশেষ মতামত" />
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.5fr_1fr]">
          {lead && (
            // Text sits on the picture. 16:9 as before from tablet up; a taller 4:5 crop on phones
            // so the headline, excerpt and byline always fit inside the image.
            <Link
              href={href.opinion(lead.id)}
              className="group relative isolate flex aspect-[4/5] w-full min-w-0 flex-col justify-end overflow-hidden bg-ink sm:aspect-[16/9]"
            >
              {lead.image && (
                <img
                  src={lead.image}
                  alt=""
                  className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10"
                style={{
                  background:
                    'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 30%, rgba(0,0,0,0.4) 58%, rgba(0,0,0,0) 85%)',
                }}
              />
              <div className="p-5 text-white md:p-7">
                <h3 className="font-display text-2xl font-bold leading-snug transition-colors duration-150 group-hover:text-brand-tint md:text-[32px] md:leading-tight">
                  {lead.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-white/85 md:mt-3 md:line-clamp-2">{lead.excerpt}</p>
                <div className="mt-4 md:mt-5">
                  <OpinionByline opinion={lead} showDesignation light />
                </div>
              </div>
            </Link>
          )}
          <ul className="divide-y divide-ink/15 lg:border-l lg:border-ink/15 lg:pl-10">
            {supporting.map((o) => (
              <li key={o.id} className="py-6 first:pt-0">
                <Link href={href.opinion(o.id)} className="group grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
                  {o.image && (
                    <div className="row-span-2 h-20 w-20 overflow-hidden bg-canvas sm:h-[88px] sm:w-[88px]">
                      <img
                        src={o.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05] motion-reduce:transform-none"
                      />
                    </div>
                  )}
                  <div className="col-start-2 min-w-0">
                    <h3 className="font-display text-xl font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                      {o.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{o.excerpt}</p>
                  </div>
                  <div className="col-start-2 mt-4">
                    <OpinionByline opinion={o} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>}

      {popular.length > 0 && <section aria-label="আলোচিত মতামত" className="mx-auto max-w-[1105px] px-5 pb-14 md:pb-16">
        <JournalHeading title="আলোচিত মতামত" note="এই সপ্তাহে সবচেয়ে বেশি পঠিত" />
        <OpinionQuoteGrid opinions={popular} showImages />
      </section>}

      {editorial && <section aria-label="সম্পাদকীয় নিবন্ধ" className="bg-paper py-14 md:py-16">
        <div className="mx-auto max-w-[760px] px-5">
          <p className="text-center text-sm font-semibold text-brand">সম্পাদকীয় নিবন্ধ · {editorial.date}</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold leading-snug text-ink md:text-[40px]">
            <Link href={href.opinion(editorial.id)} className="transition-colors duration-150 hover:text-brand">
              {editorial.title}
            </Link>
          </h2>
          <div className="mx-auto mt-6 h-px w-16 bg-foreground" />
          <div className="mt-8 space-y-5 text-[18px] leading-[1.9] text-ink">
            {editorial.paragraphs.map((p, i) => (
              <p
                key={i}
                className={i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:font-black first-letter:leading-[0.9] first-letter:text-brand' : ''}
              >
                {p}
              </p>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-4">
            <Link
              href={href.opinion(editorial.id)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-dark"
            >
              সম্পাদকীয়টি আলাদা পাতায় পড়ুন <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <p className="text-sm font-semibold text-ink-muted">— সম্পাদকমণ্ডলী</p>
          </div>
        </div>
      </section>}

      {writers.length > 0 && <section aria-label="লেখকদের কলাম" className="border-y border-ink/10 bg-white py-14 md:py-16">
        <div className="mx-auto max-w-[1105px] px-5">
          <JournalHeading title="লেখকদের কলাম" note="নিয়মিত কলামিস্ট" />
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
            {writers.map((a) => {
              return (
                <li key={a.id}>
                  <Link href={href.author(a.id)} className="group flex h-full flex-col items-start">
                    <AuthorAvatar author={a} size="lg" />
                    <p className="mt-4 text-xs font-semibold text-brand">{a.column}</p>
                    <h3 className="mt-1 text-base font-bold text-ink transition-colors duration-150 group-hover:text-brand">{a.name}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{a.designation}</p>
                    {a.latestTitle && <p className="mt-auto pt-4 text-sm font-semibold leading-snug text-ink">{a.latestTitle}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>}

      {recent.length > 0 && <section aria-label="সাম্প্রতিক মতামত" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
        <JournalHeading title="সাম্প্রতিক মতামত" />
        <OpinionList opinions={recent} />
      </section>}
    </>
  );
}
