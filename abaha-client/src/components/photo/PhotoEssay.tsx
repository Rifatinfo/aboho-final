'use client';

import { useCallback, useState } from 'react';
import { Maximize2Icon } from 'lucide-react';
import { Lightbox } from './Lightbox';
import { toBengaliDigits } from '@/utils/bengali';
import type { PhotoFrame } from '@/utils/photos';

type PhotoEssayProps = { frames: PhotoFrame[]; photographer: string; location: string };

/** Numbered two-digit label: ০১, ০২ … */
const label = (i: number) => toBengaliDigits(String(i + 1).padStart(2, '0'));

/** Opening frame alone, then alternating two-up pairs and single wide frames. */
function layoutRows(frames: PhotoFrame[]): { start: number; items: PhotoFrame[] }[] {
  const rows = frames.length > 0 ? [{ start: 0, items: [frames[0]] }] : [];
  let pair = true;
  for (let i = 1; i < frames.length; pair = !pair) {
    const size = pair && i + 1 < frames.length ? 2 : 1;
    rows.push({ start: i, items: frames.slice(i, i + size) });
    i += size;
  }
  return rows;
}

type FrameProps = { frame: PhotoFrame; index: number; wide: boolean; onOpen: (index: number) => void };

function Frame({ frame, index, wide, onOpen }: FrameProps) {
  return (
    <figure>
      <button
        type="button"
        onClick={() => onOpen(index)}
        aria-label={`ছবি ${label(index)} বড় করে দেখুন`}
        className="group relative block w-full overflow-hidden bg-canvas"
      >
        <img
          src={frame.image}
          alt={frame.caption}
          loading={index === 0 ? 'eager' : 'lazy'}
          className={`w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] ${wide ? 'aspect-[16/9]' : 'aspect-[4/5]'}`}
        />
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2Icon className="h-4 w-4" />
        </span>
      </button>
      <figcaption className="mt-3 flex gap-3 text-sm leading-relaxed text-ink-muted">
        <span className="font-display font-bold text-brand">{label(index)}</span>
        <span>{frame.caption}</span>
      </figcaption>
    </figure>
  );
}

/** The photo-essay sequence on a story's detail page. Any frame opens in the lightbox. */
export function PhotoEssay({ frames, photographer, location }: PhotoEssayProps) {
  const [open, setOpen] = useState<number | null>(null);
  const onChange = useCallback((i: number | null) => setOpen(i), []);

  return (
    <>
      <div className="space-y-10 md:space-y-14">
        {layoutRows(frames).map((row) => (
          <div key={row.start} className={row.items.length === 2 ? 'grid gap-6 md:grid-cols-2' : ''}>
            {row.items.map((f, j) => (
              <Frame key={f.id} frame={f} index={row.start + j} wide={row.items.length === 1} onOpen={setOpen} />
            ))}
          </div>
        ))}
      </div>
      <Lightbox frames={frames} index={open} onChange={onChange} photographer={photographer} location={location} />
    </>
  );
}
