
import { MediaComparison } from './MediaComparison';
import { FactTeaserGrid } from './FactTeaserGrid';
import { mediaReports } from '@/data/factcheck';
import { NewsroomHeading } from './NewsroomHeading';

export function MediaWatch({ reports = mediaReports }: { reports?: typeof mediaReports }) {
  return (
    <section aria-label="মিডিয়া ওয়াচ" className="mx-auto max-w-[1105px] px-5 py-14 md:py-16">
      <NewsroomHeading title="মিডিয়া ওয়াচ" note="গণমাধ্যমের জবাবদিহি" />
      <MediaComparison />
      <div className="mt-10">
        <FactTeaserGrid
          items={reports.map((r) => ({ id: r.id, title: r.title, summary: r.summary, date: r.date, image: r.image, label: 'মিডিয়া ওয়াচ রিপোর্ট' }))}
        />
      </div>
    </section>
  );
}
