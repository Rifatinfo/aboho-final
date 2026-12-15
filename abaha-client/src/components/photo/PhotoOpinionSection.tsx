import Link from 'next/link';

import { href } from '@/constants/routes';
import type { PhotoOpinion } from '@/data/photos';
import { PhotoSectionTitle } from './PhotoSectionTitle';

type PhotoOpinionSectionProps = { opinions: PhotoOpinion[]; title?: string; note?: string };

export function PhotoOpinionSection({ opinions, title = 'মন্তব্য', note = 'ছবি নিয়ে ভাবনা' }: PhotoOpinionSectionProps) {
  const [lead, ...rest] = opinions;
  if (!lead) return null;

  return (
    <section aria-label={title} className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
      <PhotoSectionTitle title={title} note={note} />
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <Link href={href.photo(lead.id)} className="group block">
          <div className="overflow-hidden">
            <img
              src={lead.image}
              alt=""
              className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
          </div>
          <h3 className="mt-5 font-display text-3xl font-bold leading-tight text-ink transition-colors duration-150 group-hover:text-brand">
            {lead.title}
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{lead.summary}</p>
          <Byline opinion={lead} />
        </Link>

        <ul className="divide-y divide-line border-t border-line lg:border-t-0">
          {rest.map((o) => (
            <li key={o.id} className="py-6 first:pt-6 lg:first:pt-0">
              <Link href={href.photo(o.id)} className="group block">
                <h3 className="font-display text-xl font-bold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                  {o.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{o.summary}</p>
                <Byline opinion={o} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Byline({ opinion }: { opinion: PhotoOpinion }) {
  return (
    <div className="mt-4 flex items-center gap-3">
      <img src={opinion.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
      <div className="text-sm">
        <p className="font-semibold text-ink">{opinion.author}</p>
        <p className="text-xs text-ink-muted">
          {opinion.role} · {opinion.date}
        </p>
      </div>
    </div>
  );
}
