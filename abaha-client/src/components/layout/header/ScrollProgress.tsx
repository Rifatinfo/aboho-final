'use client';

import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';

/**
 * A thin brand-colored line along the bottom of the sticky menu bar that grows
 * from left to right as the reader scrolls down the page. Empty at the top of
 * the page, full width at the bottom.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const reduceMotion = useReducedMotion();
  const smooth = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });

  return (
    <motion.span
      aria-hidden="true"
      style={{ scaleX: reduceMotion ? scrollYProgress : smooth }}
      className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-[3px] origin-left bg-brand dark:bg-brand-tint"
    />
  );
}
