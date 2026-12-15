import type { PhotoCard } from '@/data/photos';

/** `as="p"` on the detail page, where the page's own h1 carries the headline. */
type PhotoCardVisualProps = { card: PhotoCard; size?: 'sm' | 'lg'; as?: 'h3' | 'p' };

/** The square card artwork. Shared by the listing tile and the photocard detail page. */
export function PhotoCardVisual({ card, size = 'sm', as: Heading = 'h3' }: PhotoCardVisualProps) {
  const dark = card.kind === 'stat' || card.kind === 'photo';
  const lg = size === 'lg';

  return (
    <div className={`relative flex aspect-square flex-col overflow-hidden ${lg ? 'p-8 md:p-10' : 'p-6 md:p-7'} ${surface(card.kind)}`}>
      {card.kind === 'photo' && card.image && (
        <>
          <img src={card.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/60 to-transparent" />
        </>
      )}

      <div className="relative flex items-center justify-between">
        <span className={`font-semibold ${lg ? 'text-sm' : 'text-xs'} ${dark ? 'text-brand-accent' : 'text-brand'}`}>{card.topic}</span>
        <span className={`font-display font-bold ${lg ? 'text-lg' : 'text-sm'} ${dark ? 'text-white/70' : 'text-brand'}`}>আবহ</span>
      </div>

      <div className="relative mt-auto">
        {card.kind === 'stat' && (
          <>
            <p className={`font-display font-black leading-none text-white ${lg ? 'text-7xl md:text-8xl' : 'text-6xl md:text-7xl'}`}>{card.stat}</p>
            <p className={`mt-2 text-white/70 ${lg ? 'text-base' : 'text-sm'}`}>{card.statLabel}</p>
            <Heading className={`mt-5 border-t border-white/25 pt-4 font-semibold leading-snug text-white ${lg ? 'text-2xl' : 'text-lg'}`}>
              {card.headline}
            </Heading>
          </>
        )}
        {card.kind === 'photo' && (
          <Heading className={`font-display font-bold leading-tight text-white ${lg ? 'text-3xl md:text-4xl' : 'text-2xl md:text-[28px]'}`}>
            {card.headline}
          </Heading>
        )}
        {card.kind === 'quote' && (
          <>
            <span aria-hidden="true" className={`font-display leading-none text-brand ${lg ? 'text-8xl' : 'text-7xl'}`}>“</span>
            <Heading className={`-mt-4 font-display font-bold leading-snug text-ink ${lg ? 'text-3xl md:text-4xl' : 'text-2xl'}`}>
              {card.headline}
            </Heading>
            <p className={`mt-4 text-ink-muted ${lg ? 'text-base' : 'text-sm'}`}>— {card.quoteBy}</p>
          </>
        )}
        {card.kind === 'compare' && (
          <>
            <Heading className={`font-display font-bold leading-tight text-ink ${lg ? 'text-3xl md:text-4xl' : 'text-2xl'}`}>{card.headline}</Heading>
            <dl className="mt-5 divide-y divide-line border-y border-line">
              {card.compare?.map((row) => (
                <div key={row.label} className={`flex items-center justify-between ${lg ? 'py-3.5' : 'py-2.5'}`}>
                  <dt className={`text-ink-muted ${lg ? 'text-base' : 'text-sm'}`}>{row.label}</dt>
                  <dd className={`font-display font-bold text-brand ${lg ? 'text-2xl' : 'text-xl'}`}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </div>
  );
}

function surface(kind: PhotoCard['kind']): string {
  if (kind === 'stat') return 'bg-brand';
  if (kind === 'photo') return 'bg-brand-dark';
  if (kind === 'quote') return 'bg-paper';
  return 'border border-line bg-white';
}
