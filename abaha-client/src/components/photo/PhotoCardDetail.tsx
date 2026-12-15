import { Breadcrumb, type Crumb } from '@/components/news/Breadcrumb';
import { ShareButtons } from '@/components/news/ShareButtons';
import { PhotoCardVisual } from './PhotoCardVisual';
import { PhotoCardItem } from './PhotoCardItem';
import { PhotoSectionTitle } from './PhotoSectionTitle';
import { photoCards, type PhotoCard } from '@/data/photos';

/** `/photo/[id]` for a photocard: the card large, its context and source, then more cards. */
export function PhotoCardDetail({ card, crumbs, pool = photoCards }: { card: PhotoCard; crumbs: Crumb[]; pool?: PhotoCard[] }) {
  const more = pool.filter((c) => c.id !== card.id).slice(0, 3);

  return (
    <div className="w-full bg-white">
      <div className="mx-auto max-w-[1105px] px-5 pt-6">
        <Breadcrumb items={crumbs} />
      </div>

      <article className="mx-auto grid max-w-[1105px] gap-10 px-5 py-10 md:py-14 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-14">
        <PhotoCardVisual card={card} size="lg" as="p" />

        <div className="flex flex-col">
          <p className="text-sm font-semibold text-brand">ফটোকার্ড · {card.topic}</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.25] text-ink md:text-[40px]">{card.headline}</h1>
          <p className="mt-5 text-[17px] leading-[1.9] text-ink">{card.context}</p>

          <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-muted">তথ্যসূত্র</dt>
              <dd className="text-right font-semibold text-ink">{card.source}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-muted">বিষয়</dt>
              <dd className="font-semibold text-ink">{card.topic}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-muted">প্রকাশ</dt>
              <dd className="font-semibold text-ink">{card.date}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 lg:mt-auto lg:pt-8">
            <p className="text-xs text-ink-faint">কার্ডটি সূত্র উল্লেখ করে শেয়ার করা যাবে।</p>
            <ShareButtons title={card.headline} />
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section aria-label="আরও ফটোকার্ড" className="border-t border-line bg-canvas py-14 md:py-20">
          <div className="mx-auto max-w-[1105px] px-5">
            <PhotoSectionTitle title="আরও ফটোকার্ড" note="তথ্য, এক নজরে" />
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((c) => (
                <li key={c.id}>
                  <PhotoCardItem card={c} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
