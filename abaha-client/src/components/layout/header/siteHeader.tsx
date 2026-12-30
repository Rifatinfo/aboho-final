"use client";
import  { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { SearchIcon } from 'lucide-react';
import { MenuToggle } from './MenuToggle';
import { Logo } from './Logo';
import { useSiteData } from '@/components/providers/site-data';
import { MegaMenu } from './MegaMenu';
import { MobileMenu } from './MobileMenu';
import { TodayDate } from './TodayDate';
import { ThemeToggle } from './ThemeToggle';
import { ScrollProgress } from './ScrollProgress';


/**
 * The current path is only known per request, so it streams in: the header
 * itself renders at once (no link highlighted), which keeps every page
 * prerenderable and able to regenerate after a CMS change.
 */
export function SiteHeader() {
  return (
    <Suspense fallback={<HeaderView pathname="/" />}>
      <HeaderWithPath />
    </Suspense>
  );
}

function HeaderWithPath() {
  return <HeaderView pathname={usePathname()} />;
}

function HeaderView({ pathname }: { pathname: string }) {
  const { primaryNav } = useSiteData();
  // The content sections have their own page heads (and breadcrumbs on detail pages), so no strip there.
  const noBreadcrumbSections = ['/news', '/video', '/photo', '/opinion', '/fact-check', '/special', '/preview', '/about', '/editorial-policy', '/contact', '/team', '/submit', '/advertise', '/careers', '/privacy', '/terms'];
  const showBreadcrumb =
    pathname !== '/' && !noBreadcrumbSections.some((s) => pathname === s || pathname.startsWith(`${s}/`));
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // True once the logo row (h-20 = 80px) has scrolled away and only the menu row is pinned.
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      setStuck(window.scrollY >= 80);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Publishes where the header ends (--site-header-h) so full-screen sections
  // like the home hero can fill exactly the rest of the screen on any device.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--site-header-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    if (!isDesktop) document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, isDesktop]);

  // ---- Open on hover (desktop with a mouse only) -------------------------------
  // Hovering the menu button opens the mega menu; it stays open while the pointer
  // is over the nav row or the panel and closes shortly after the pointer leaves.
  // A click on the button while it is hover-opened "pins" it open instead of
  // closing it; a menu opened by click never closes on mouse-leave.
  const hoverOpened = useRef(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = closeTimer.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);
  useEffect(() => {
    if (!open) hoverOpened.current = false; // closed by Escape / backdrop / a link: forget the hover state
  }, [open]);

  const canHover = () => isDesktop && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const onToggleEnter = () => {
    if (!canHover()) return;
    clearTimers();
    if (open) return;
    openTimer.current = setTimeout(() => {
      hoverOpened.current = true;
      setOpen(true);
    }, 80); // a short delay so sweeping the mouse across the button doesn't flash the menu
  };

  // Left the button before the open delay ran out: it was only a pass-over, so don't open.
  const onToggleLeave = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    openTimer.current = null;
  };

  const onNavEnter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  const onNavLeave = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    openTimer.current = null;
    if (!open || !hoverOpened.current) return;
    closeTimer.current = setTimeout(() => {
      hoverOpened.current = false;
      setOpen(false);
    }, 200); // grace period for moving between the button and the panel
  };

  const onToggleClick = () => {
    clearTimers();
    if (open && hoverOpened.current) {
      hoverOpened.current = false; // pin it open
      return;
    }
    setOpen((v) => !v);
  };

  return (
    <>
    {/* Sticky with top = -masthead height: the logo row scrolls away, the menu row stays pinned. */}
    <header
      ref={headerRef}
      data-site-header=""
      // Home page only: after leaving it, Next keeps the home page (and its hero) hidden in the DOM.
      data-home={pathname === "/" ? "" : undefined}
      data-solid={stuck || open ? "" : undefined}
      className="sticky -top-20 z-[60] w-full bg-white transition-colors duration-200 overlay:bg-transparent"
    >
      {/* Over the home hero: a soft shade behind the white text. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden bg-gradient-to-b from-black/55 to-transparent overlay:block" />
      {/* Masthead (white of its own, so the menu backdrop never greys it) */}
      <div className="bg-white transition-colors duration-200 overlay:bg-transparent">
      <div className="mx-auto flex h-20 max-w-site items-center justify-between px-5">
        {/* Both side columns share one width so the logo stays centred. */}
        <div className="w-20 lg:w-48">
          <div className="lg:hidden">
            <MenuToggle open={open} onClick={() => setOpen((v) => !v)} controls="site-menu" />
          </div>
          <TodayDate className="hidden text-sm text-ink-muted overlay:text-white/85 lg:block" />
        </div>
        <Logo className="h-9 md:h-12" />
        <div className="flex w-20 items-center justify-end gap-1 lg:w-48">
          <ThemeToggle />
          <button
            type="button"
            aria-label="খুঁজুন"
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-md text-brand transition-colors duration-150 hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand overlay:text-white overlay:hover:bg-white/10"
          >
            <SearchIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
      </div>

      {/* Primary nav */}
      <nav
        aria-label="প্রধান মেনু"
        onMouseEnter={onNavEnter}
        onMouseLeave={onNavLeave}
        className={`relative border-y border-ink-line bg-white transition-[background-color,border-color,box-shadow] duration-200 overlay:border-white/15 overlay:bg-transparent ${stuck ? "shadow-[0_8px_18px_-12px_rgba(2,58,77,0.35)]" : ""}`}
      >
        <div className="mx-auto flex max-w-site items-center px-5 lg:justify-center">
          <div className={`${stuck ? "block" : "hidden"} py-2 pr-2 lg:block lg:pr-4`} onMouseEnter={onToggleEnter} onMouseLeave={onToggleLeave}>
            <MenuToggle open={open} onClick={onToggleClick} controls="site-menu" />
          </div>
          {/* scroll-px-4: snapping keeps the 16px edge inset instead of scrolling past the list's padding. */}
          <ul className="no-scrollbar -mx-4 flex flex-1 snap-x scroll-px-4 items-center gap-2 overflow-x-auto px-4 py-2.5 lg:mx-0 lg:flex-none lg:justify-center lg:gap-3 lg:scroll-px-0 lg:px-0 lg:py-0">
            {primaryNav.map((f) => {
              const isActive = f.href === '/news' ? pathname.startsWith('/news') : pathname === f.href;
              return (
                <li key={f.label} className="snap-start">
                  <Link
                    href={f.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative block whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[15px] transition-colors duration-150 lg:rounded-none lg:border-0 lg:px-3 lg:py-4 ${
                      isActive
                        ? 'border-brand bg-brand text-white lg:bg-transparent lg:text-brand lg:dark:bg-transparent'
                        : 'border-ink-line text-ink hover:text-brand overlay:border-white/30 overlay:text-white overlay:hover:text-white/75'
                    }`}
                  >
                    {f.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute inset-x-3 bottom-0 hidden h-[3px] rounded-t bg-brand dark:bg-brand-tint lg:block"
                        transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Reading progress along the bar's bottom edge (not on the home page) */}
        {pathname !== '/' && <ScrollProgress />}

        <AnimatePresence>
          {open && isDesktop && <MegaMenu id="site-menu" onNavigate={() => setOpen(false)} />}
        </AnimatePresence>
      </nav>

      {/* Desktop backdrop */}
      <AnimatePresence>
        {open && isDesktop && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 -z-10 bg-ink/30 dark:bg-black/60"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && !isDesktop && (
          <MobileMenu key="mobile-menu" id="site-menu" onClose={() => setOpen(false)} />
        )}
      </AnimatePresence>
    </header>

      {/* Breadcrumb bar (outside the sticky header, so it scrolls away with the page) */}
      {showBreadcrumb && (
        <div className="bg-brand">
          <div className="mx-auto max-w-site px-4 py-3 lg:px-6 lg:py-4">
            <Link href="/" className="text-[15px] font-semibold text-white">
              প্রচ্ছদ
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
