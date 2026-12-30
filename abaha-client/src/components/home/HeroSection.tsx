'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';

export type HeroStory = { category: string; title: string; deck: string; image: string; href?: string };

/** How long each story stays before the next one fades in. */
const INTERVAL_MS = 5000;
/** A drag counts as a swipe past this distance, or a shorter quick flick. */
const SWIPE_PX = 60;
const FLICK_PX = 20;
const FLICK_PX_PER_MS = 0.4;
/** Movement before deciding between a horizontal swipe and a vertical scroll. */
const AXIS_LOCK_PX = 8;

type Gesture = { id: number; x: number; y: number; t: number; axis: 'x' | 'y' | null };

/**
 * The lead stories, from the CMS. With more than one, the hero moves to the
 * next story on its own (crossfade, with a slow zoom on the photo). It has no
 * arrows or dots. Readers can swipe (touch) or drag (mouse) sideways to go to
 * the next or previous story; vertical swipes still scroll the page.
 * It holds still while the mouse is over it, while a keyboard user is inside
 * it, during a drag, and while the tab is in the background; after a swipe
 * the next story gets its full time.
 */
export function HeroSection({ stories }: { stories: HeroStory[] }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const swallowClick = useRef(false);
  const count = stories.length;
  const active = count ? index % count : 0;
  const dragging = dragX !== null;

  useEffect(() => {
    const sync = () => setPageHidden(document.visibilityState !== 'visible');
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  // One timer per slide, so a slide changed by hand also gets its full time.
  useEffect(() => {
    if (count < 2 || hovered || focused || pageHidden || dragging) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [active, count, hovered, focused, pageHidden, dragging]);

  if (!count) return null;

  const go = (step: number) => setIndex((i) => (((i % count) + step) % count + count) % count);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (count < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), axis: null };
    swallowClick.current = false;
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.axis) {
      if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (g.axis === 'y') {
        gesture.current = null; // a scroll, not a swipe
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      swallowClick.current = true; // releasing over the link must not open it
    }
    setDragX(dx);
  };

  const endGesture = (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== e.pointerId || g.axis !== 'x') return;
    setDragX(null);
    if (cancelled) return;
    const dx = e.clientX - g.x;
    const speed = Math.abs(dx) / Math.max(1, performance.now() - g.t);
    if (Math.abs(dx) >= SWIPE_PX || (Math.abs(dx) >= FLICK_PX && speed >= FLICK_PX_PER_MS)) go(dx < 0 ? 1 : -1);
  };

  return (
    <section
      aria-label="প্রধান খবর"
      aria-roledescription="carousel"
      data-hero-overlay=""
      className={`relative -mt-[var(--site-header-h)] w-full touch-pan-y select-none overflow-hidden bg-black text-white ${dragging ? 'cursor-grabbing' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
      onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endGesture(e, false)}
      onPointerCancel={(e) => endGesture(e, true)}
      onClickCapture={(e) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {stories.map((story, i) => (
        <img
          key={`${story.href ?? story.title}-img`}
          src={story.image}
          alt=""
          draggable={false}
          loading={i === 0 ? 'eager' : 'lazy'}
          fetchPriority={i === 0 ? 'high' : 'auto'}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] ease-out motion-reduce:transition-none ${
            i === active ? 'scale-100 opacity-70 [transition-duration:800ms,5600ms]' : 'scale-[1.06] opacity-0 [transition-duration:800ms,0ms] motion-reduce:scale-100'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-black/40" aria-hidden="true" />

      {/* Fills the whole screen, under the see-through header (svh: stays put while mobile browser bars show/hide). */}
      <div className="relative mx-auto flex min-h-[100svh] max-w-site flex-col justify-end px-4 pb-8 pt-[calc(var(--site-header-h)+3rem)] lg:px-6 lg:pb-10">
        {/* Every story sits in the same grid cell, so the hero is as tall as its longest story and never jumps. */}
        <div className="grid">
          {stories.map((story, i) => {
            const shown = i === active;
            // While dragging, the story follows the pointer a little and fades, then springs back or gives way.
            const follow = shown && dragX !== null ? { translate: `${dragX * 0.35}px 0`, opacity: Math.max(0.35, 1 - Math.abs(dragX) / 500), transition: 'none' } : undefined;
            return (
              <a
                key={`${story.href ?? story.title}-text`}
                href={story.href ?? '#'}
                draggable={false}
                aria-hidden={!shown}
                inert={!shown}
                style={follow}
                className={`group col-start-1 row-start-1 block max-w-2xl self-end transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none ${
                  shown ? 'translate-y-0 opacity-100 delay-150' : 'pointer-events-none translate-y-3 opacity-0'
                }`}
              >
                <span className="text-sm font-semibold text-white/80">{story.category}</span>
                <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl lg:leading-[1.15]">
                  <span className="decoration-white/70 decoration-2 underline-offset-[0.18em] group-hover:underline group-focus-visible:underline lg:decoration-[3px]">
                    {story.title}
                  </span>
                </h1>
                {/* lg:mt-[13px] (not 16px) reproduces the design's title→excerpt spacing at desktop width. */}
                {story.deck && <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 lg:mt-[13px] lg:text-lg">{story.deck}</p>}
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
