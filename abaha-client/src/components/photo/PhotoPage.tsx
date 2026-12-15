import { SubNav } from '@/components/shared/SubNav';
import { PhotoHero } from './PhotoHero';
import { PhotographySections, type PhotoSectionsData } from './PhotographySections';
import { PhotoSectionTitle } from './PhotoSectionTitle';
import { PhotoCardItem } from './PhotoCardItem';
import { PhotoOpinionSection } from './PhotoOpinionSection';
import { photoCards, photoHero, photoOpinions, photoTabs, type PhotoCard, type PhotoOpinion, type PhotoStory } from '@/data/photos';
import { ROUTES } from '@/constants/routes';

/** The /photo route composed by the CMS. */
export interface PhotoPageData extends PhotoSectionsData {
  tabs: { id: string; label: string }[];
  hero?: PhotoStory;
  cards: PhotoCard[];
  comments: PhotoOpinion[];
}

/** `/photo` and `/photo?tab=photo|card|comment`, plus `&page=N` for the photo-story grid. */
export function PhotoPage({ activeId, page, data }: { activeId?: string; page?: number; data?: PhotoPageData }) {
  const tabs = data?.tabs ?? photoTabs;
  const active = tabs.find((t) => t.id === activeId)?.id ?? 'all';
  const show = (id: string) => active === 'all' || active === id;
  const hero = data ? data.hero : photoHero;
  const cards = data ? data.cards : photoCards;
  const comments = data ? data.comments : photoOpinions;

  return (
    <div className="w-full bg-white">
      {hero && <PhotoHero story={hero} as="h2" />}

      <div className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1105px] items-end justify-between gap-6 px-5 pt-4">
          <h1 className="hidden pb-3 font-display text-xl font-bold text-ink md:block">ছবি</h1>
          <SubNav label="ছবির বিভাগ" tabs={tabs} activeId={active} basePath={ROUTES.PHOTO} />
        </div>
      </div>

      {show('photo') && <PhotographySections page={page} tab={active} data={data} />}

      {show('card') && cards.length > 0 && (
        <section aria-label="ফটোকার্ড" className="mx-auto max-w-[1105px] px-5 py-14 md:py-20">
          <PhotoSectionTitle title="ফটোকার্ড" note="তথ্য, এক নজরে" />
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => (
              <li key={c.id}>
                <PhotoCardItem card={c} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {show('comment') && comments.length > 0 && <PhotoOpinionSection opinions={comments} />}
    </div>
  );
}
