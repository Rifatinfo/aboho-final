import { Chapter } from "@/data/chapters";


export function ChapterTimeline({ chapter }: { chapter: Chapter }) {
  if (chapter.timeline.length === 0) return null;
  return (
    <ol className="relative border-l-2 pl-8" style={{ borderColor: chapter.theme.accent }}>
      {chapter.timeline.map((t) => (
        <li key={t.year} className="relative pb-8 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute -left-[41px] top-1.5 h-4 w-4 rounded-full border-4 border-white"
            style={{ backgroundColor: chapter.theme.accent }}
          />
          <p className="font-display text-xl font-black" style={{ color: chapter.theme.bg }}>
            {t.year}
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-ink">{t.text}</p>
        </li>
      ))}
    </ol>
  );
}
