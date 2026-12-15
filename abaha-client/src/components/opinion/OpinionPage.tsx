import { SubNav } from '@/components/shared/SubNav';
import { OpinionHero } from './OpinionHero';
import { OpinionSections, type OpinionSectionsData } from './OpinionSections';
import { VideoOpinionSection } from './VideoOpinionSection';
import { heroOpinion, opinionTabs, videoOpinions, type Opinion, type VideoOpinion } from '@/data/opinion';
import { ROUTES } from '@/constants/routes';

/** The /opinion route composed by the CMS. */
export interface OpinionPageData extends OpinionSectionsData {
  tabs: { id: string; label: string }[];
  hero?: Opinion;
  videos: VideoOpinion[];
}

/** `/opinion` and `/opinion?tab=opinion|video`. */
export function OpinionPage({ activeId, data }: { activeId?: string; data?: OpinionPageData }) {
  const tabs = data?.tabs ?? opinionTabs;
  const hero = data ? data.hero : heroOpinion;
  const active = tabs.find((t) => t.id === activeId)?.id ?? 'all';
  const show = (id: string) => active === 'all' || active === id;

  return (
    <div className="w-full bg-white">
      <div className="bg-paper">
        <div className="mx-auto max-w-[1105px] px-5 pt-10">
          <div className="border-b border-ink pb-5 text-center">
            <p className="text-xs font-semibold text-ink-muted">আবহ · মত ও বিশ্লেষণ</p>
            <h1 className="mt-2 font-display text-5xl font-black text-ink md:text-6xl">সম্পাদকীয়</h1>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-ink-muted">যুক্তি, ভিন্নমত আর দায়িত্বশীল আলোচনার জায়গা।</p>
          </div>
          <div className="flex justify-center border-b border-ink/15 pt-3">
            <SubNav label="সম্পাদকীয় বিভাগ" tabs={tabs} activeId={active} variant="rule" basePath={ROUTES.OPINION} />
          </div>
        </div>
        {active !== 'video' && hero && (
          <div className="mx-auto max-w-[1105px] px-5 py-12 md:py-16">
            <OpinionHero opinion={hero} />
          </div>
        )}
      </div>

      {show('opinion') && <OpinionSections data={data} />}
      {show('video') && <VideoOpinionSection videos={data ? data.videos : videoOpinions} />}
    </div>
  );
}
