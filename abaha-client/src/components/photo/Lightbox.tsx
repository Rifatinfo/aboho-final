'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CameraIcon, ChevronLeftIcon, ChevronRightIcon, MapPinIcon, XIcon } from 'lucide-react';
import { toBengaliDigits } from '@/utils/bengali';
import type { PhotoFrame } from '@/utils/photos';

type LightboxProps = {
  frames: PhotoFrame[];
  /** Open frame, or null when closed. */
  index: number | null;
  onChange: (index: number | null) => void;
  photographer: string;
  location: string;
};

export function Lightbox({ frames, index, onChange, photographer, location }: LightboxProps) {
  const open = index !== null;
  const frame = open ? frames[index] : null;
  const hasPrev = open && index > 0;
  const hasNext = open && index < frames.length - 1;

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChange(null);
      if (e.key === 'ArrowLeft' && index > 0) onChange(index - 1);
      if (e.key === 'ArrowRight' && index < frames.length - 1) onChange(index + 1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, frames.length, onChange]);

  const navBtn =
    'absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/25 md:flex';

  return (
    <AnimatePresence>
      {frame && index !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={frame.caption}
          className="fixed inset-0 z-[120] flex flex-col bg-black/95"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          onClick={() => onChange(null)}
        >
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="বন্ধ করুন"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20"
          >
            <XIcon className="h-5 w-5" />
          </button>
          {hasPrev && (
            <button type="button" aria-label="আগের ছবি" className={`${navBtn} left-4`} onClick={(e) => { e.stopPropagation(); onChange(index - 1); }}>
              <ChevronLeftIcon className="h-6 w-6" />
            </button>
          )}
          {hasNext && (
            <button type="button" aria-label="পরের ছবি" className={`${navBtn} right-4`} onClick={(e) => { e.stopPropagation(); onChange(index + 1); }}>
              <ChevronRightIcon className="h-6 w-6" />
            </button>
          )}

          <motion.figure
            key={frame.id}
            className="m-auto flex w-full max-w-6xl flex-col px-4 py-14 md:px-20"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={frame.image} alt={frame.caption} className="max-h-[72vh] w-full object-contain" />
            <figcaption className="mt-5 grid gap-3 text-white md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <p className="text-xs font-semibold text-white/50">
                  {toBengaliDigits(index + 1)} / {toBengaliDigits(frames.length)}
                </p>
                <p className="mt-1 max-w-2xl text-base leading-relaxed text-white/85">{frame.caption}</p>
              </div>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
                <span className="flex items-center gap-1.5"><CameraIcon className="h-3.5 w-3.5" />{photographer}</span>
                <span className="flex items-center gap-1.5"><MapPinIcon className="h-3.5 w-3.5" />{location}</span>
              </p>
            </figcaption>
            {frames.length > 1 && (
              <div className="mt-6 flex justify-center gap-3 md:hidden">
                <button type="button" disabled={!hasPrev} onClick={() => onChange(index - 1)} aria-label="আগের ছবি" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white disabled:opacity-30">
                  <ChevronLeftIcon className="h-5 w-5" />
                </button>
                <button type="button" disabled={!hasNext} onClick={() => onChange(index + 1)} aria-label="পরের ছবি" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white disabled:opacity-30">
                  <ChevronRightIcon className="h-5 w-5" />
                </button>
              </div>
            )}
          </motion.figure>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
