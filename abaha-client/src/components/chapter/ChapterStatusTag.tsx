import { getStatus, statusLabel } from '@/utils/chapter';
import type { Chapter } from '@/data/chapters';

/** Renders only when the chapter's dates make it upcoming or ongoing. `today` is "YYYY-MM-DD". */
export function ChapterStatusTag({ chapter, today }: { chapter: Chapter; today: string }) {
  const status = getStatus(chapter, today);
  if (status === 'past') return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold ${
        status === 'ongoing' ? 'theme-light bg-white text-ink' : 'border border-white/70 text-white'
      }`}
    >
      {status === 'ongoing' && <span className="h-1.5 w-1.5 rounded-full bg-live" />}
      {statusLabel[status]}
    </span>
  );
}
