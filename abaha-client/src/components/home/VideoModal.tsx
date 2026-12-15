'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import { Story } from './home';


// false while rendering on the server (no `document` there), true in the browser.
const subscribe = () => () => {};
const useIsClient = () => useSyncExternalStore(subscribe, () => true, () => false);

type VideoModalProps = { story: Story | null; onClose: () => void };

export function VideoModal({ story, onClose }: VideoModalProps) {
  const isClient = useIsClient();

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [story, onClose]);

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {story && (
        <motion.div
          key="video-modal"
          role="dialog"
          aria-modal="true"
          aria-label={story.title}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-5xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-brand-tint">{story.category}</span>
                <h2 className="mt-0.5 text-base font-semibold leading-snug text-white lg:text-lg">{story.title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ভিডিও বন্ধ করুন"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-sm bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${story.youtubeId ?? 'LXb3EKWsInQ'}?autoplay=1&rel=0`}
                title={story.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}