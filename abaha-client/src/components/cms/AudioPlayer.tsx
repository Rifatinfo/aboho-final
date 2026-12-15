"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LoaderCircleIcon, PauseIcon, PlayIcon, RotateCcwIcon, RotateCwIcon, XIcon } from "lucide-react";
import { toBengaliDigits } from "@/utils/bengali";
import { cn } from "@/utils/cn";
import type { ArticleAudio } from "@/types/article";

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
const PLAY_EVENT = "abaha:audio-play";
const SKIP = 10;

/** 3:07 / 1:02:07, in Bengali digits. */
function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return toBengaliDigits(h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`);
}

/** "৩ মিনিট ৭ সেকেন্ড", for screen readers. */
function spoken(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return [m && `${toBengaliDigits(m)} মিনিট`, sec && `${toBengaliDigits(sec)} সেকেন্ড`].filter(Boolean).join(" ") || "০ সেকেন্ড";
}

/** Seek bar: a thin track with a dot, driven by an invisible native range input (mouse, touch and keyboard). */
function Seek({ current, duration, onSeek, tone }: { current: number; duration: number; onSeek: (t: number) => void; tone: "light" | "dark" }) {
  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "relative h-4 flex-1 rounded-full has-[input:focus-visible]:ring-2",
        dark ? "has-[input:focus-visible]:ring-brand-tint/60" : "has-[input:focus-visible]:ring-brand/40 has-[input:focus-visible]:ring-offset-2",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2", dark ? "bg-white/25" : "bg-line")}>
        <div className={cn("h-full", dark ? "bg-brand-tint" : "bg-brand dark:bg-brand-tint")} style={{ width: `${progress}%` }} />
      </div>
      <div
        className={cn("pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full", dark ? "bg-brand-tint" : "bg-brand dark:bg-brand-tint")}
        style={{ left: `${progress}%` }}
      />
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        value={Math.min(current, duration || 0)}
        onChange={(e) => onSeek(Number(e.target.value))}
        disabled={!duration}
        aria-label="অডিওর অবস্থান"
        aria-valuetext={`${spoken(current)}, মোট ${spoken(duration)}`}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 disabled:cursor-default"
      />
    </div>
  );
}

/**
 * "Listen to this story" player for audio uploaded in the CMS. Once the reader
 * starts it and scrolls past, the same audio keeps playing in a bar docked to
 * the bottom of the screen (closable). Native <audio> underneath: streams
 * with range requests and works with the OS media keys / lock screen. Only one
 * player on the page plays at a time.
 */
export function AudioPlayer({
  audio,
  label = "প্রতিবেদনটি শুনুন",
  title,
  image,
  kicker,
}: {
  audio: ArticleAudio;
  label?: string;
  /** The story's headline (docked bar, lock screen). */
  title?: string;
  /** Cover image shown in the docked bar. */
  image?: string;
  /** Small line above the headline in the docked bar (category, column…). */
  kicker?: string;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(audio.duration ?? 0);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [inView, setInView] = useState(true);
  const heading = audio.title || label;
  const docked = started && !dismissed && !inView;

  // Another player started: pause this one.
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<HTMLAudioElement>).detail !== ref.current) ref.current?.pause();
    };
    window.addEventListener(PLAY_EVENT, onOther);
    return () => window.removeEventListener(PLAY_EVENT, onOther);
  }, []);

  // Is the inline player on screen? (The docked bar takes over when it isn't.)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), { threshold: 0, rootMargin: "-64px 0px 0px 0px" }); // the pinned menu row covers the top 64px
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Keep the end of the page reachable while the bar covers the bottom.
  useEffect(() => {
    if (!docked) return;
    const body = document.body;
    const previous = body.style.paddingBottom;
    body.style.paddingBottom = `${barRef.current?.offsetHeight ?? 72}px`;
    return () => {
      body.style.paddingBottom = previous;
    };
  }, [docked]);

  const toggle = async () => {
    const el = ref.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    try {
      setFailed(false);
      await el.play();
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setFailed(true);
    }
  };

  const seekTo = (time: number) => {
    const el = ref.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) ? el.duration : duration;
    el.currentTime = Math.min(Math.max(0, time), max || 0);
    setCurrent(el.currentTime);
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
    setSpeed(next);
    if (ref.current) ref.current.playbackRate = next;
  };

  const close = () => {
    ref.current?.pause();
    setDismissed(true);
  };

  const onPlay = () => {
    setPlaying(true);
    setStarted(true);
    setDismissed(false);
    window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: ref.current }));
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title ?? heading,
        artist: "আবহ",
        album: kicker ?? heading,
        ...(image && { artwork: [{ src: image }] }),
      });
      navigator.mediaSession.setActionHandler("seekbackward", () => seekTo((ref.current?.currentTime ?? 0) - SKIP));
      navigator.mediaSession.setActionHandler("seekforward", () => seekTo((ref.current?.currentTime ?? 0) + SKIP));
    }
  };

  const speedLabel = `${toBengaliDigits(speed)}×`;
  const playIcon = (size: string) =>
    waiting && playing ? (
      <LoaderCircleIcon className={cn(size, "animate-spin")} aria-hidden="true" />
    ) : playing ? (
      <PauseIcon className={cn(size, "fill-current")} aria-hidden="true" />
    ) : (
      <PlayIcon className={cn(size, "ml-0.5 fill-current")} aria-hidden="true" />
    );
  const playLabel = playing ? "বিরতি দিন" : `${heading}: চালু করুন`;

  return (
    <section ref={sectionRef} aria-labelledby={labelId} className="border-y border-line py-5">
      <audio
        ref={ref}
        src={audio.url}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={onPlay}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
          if (ref.current) ref.current.currentTime = 0;
        }}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onError={() => {
          setFailed(true);
          setPlaying(false);
          setWaiting(false);
        }}
      >
        <track kind="captions" />
      </audio>

      <div className="flex items-center gap-4 sm:gap-5">
        <button
          type="button"
          onClick={toggle}
          aria-label={playLabel}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors duration-150 hover:bg-brand-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          {playIcon("h-[18px] w-[18px]")}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p id={labelId} className="truncate font-display text-[17px] font-bold text-ink">
              {heading}
            </p>
            {failed ? (
              <span className="shrink-0 text-xs text-ink-muted">চালানো যাচ্ছে না</span>
            ) : (
              <span className="shrink-0 text-[13px] tabular-nums text-ink-muted" aria-hidden="true">
                {clock(current)} / {clock(duration)}
              </span>
            )}
          </div>
          <div className="mt-2 flex">
            <Seek current={current} duration={duration} onSeek={seekTo} tone="light" />
          </div>
        </div>

        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`গতি ${speedLabel}, বদলাতে চাপুন`}
          className="flex h-10 min-w-[3.75rem] shrink-0 items-center justify-center border border-line px-3 text-[13px] font-semibold tabular-nums text-ink transition-colors duration-150 hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {speedLabel}
        </button>
      </div>

      {/* Docked bar: rendered once playback has started, slid in while the inline player is off screen. */}
      {started &&
        !dismissed &&
        createPortal(
          <div
            ref={barRef}
            role="region"
            aria-label="অডিও প্লেয়ার"
            inert={!docked}
            className={cn(
              "fixed inset-x-0 bottom-0 z-50 bg-brand-dark text-white shadow-[0_-10px_30px_rgba(2,58,77,0.25)] transition-transform duration-300 ease-out motion-reduce:transition-none",
              docked ? "translate-y-0" : "translate-y-full",
            )}
          >
            <div className="mx-auto flex max-w-[1105px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:flex-nowrap md:gap-x-6 md:px-5">
              {/* Story */}
              <div className="flex min-w-0 flex-1 items-center gap-3 md:w-[300px] md:flex-none">
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element -- small cover thumbnail from the CMS
                  <img src={image} alt="" className="h-10 w-10 shrink-0 rounded-sm object-cover md:h-12 md:w-12" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-brand-tint">{kicker ?? heading}</p>
                  <p className="truncate text-[14px] font-bold leading-snug">{title ?? heading}</p>
                </div>
              </div>

              {/* Transport */}
              <div className="flex shrink-0 items-center gap-2 md:gap-3">
                <button
                  type="button"
                  onClick={() => seekTo(current - SKIP)}
                  aria-label="১০ সেকেন্ড পিছনে"
                  className="hidden h-9 w-9 items-center justify-center rounded-full text-white/85 transition-colors duration-150 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-tint sm:flex"
                >
                  <RotateCcwIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={playLabel}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-dark transition-transform theme-light duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-tint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark motion-reduce:transition-none"
                >
                  {playIcon("h-[18px] w-[18px]")}
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(current + SKIP)}
                  aria-label="১০ সেকেন্ড সামনে"
                  className="hidden h-9 w-9 items-center justify-center rounded-full text-white/85 transition-colors duration-150 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-tint sm:flex"
                >
                  <RotateCwIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>

              {/* Close (before the seek row on phones, last on desktop) */}
              <button
                type="button"
                onClick={close}
                aria-label="প্লেয়ার বন্ধ করুন"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-tint md:order-last"
              >
                <XIcon className="h-5 w-5" aria-hidden="true" />
              </button>

              {/* Progress */}
              <div className="flex w-full items-center gap-3 md:w-auto md:flex-1">
                <span className="w-11 shrink-0 text-right text-xs tabular-nums text-white/75">{clock(current)}</span>
                <Seek current={current} duration={duration} onSeek={seekTo} tone="dark" />
                <span className="w-11 shrink-0 text-xs tabular-nums text-white/75">{clock(duration)}</span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
