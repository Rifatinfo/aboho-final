import type { PlayableVideo, Video, VideoCategory } from '../types/video';
import { href } from '../constants/routes';
import { toBengaliDigits } from './bengali';

export function byCategory(list: Video[], category: VideoCategory): Video[] {
  return list.filter((v) => v.category === category);
}

export function mostWatched<T extends { views: number }>(list: T[], count: number): T[] {
  return [...list].sort((a, b) => b.views - a.views).slice(0, count);
}

export function getVideo(list: Video[], id: string): Video | undefined {
  return list.find((v) => v.id === id);
}

/** Where a video card links: its own detail route, or the default `/video/[id]`. */
export function videoHref(video: PlayableVideo): string {
  return video.href ?? href.video(video.id);
}

/** Same category first, then the most watched of the rest — never the video itself. */
export function upNext(list: Video[], video: Video, count: number): Video[] {
  const others = list.filter((v) => v.id !== video.id);
  const same = others.filter((v) => v.category === video.category);
  const rest = mostWatched(others.filter((v) => v.category !== video.category), others.length);
  return [...same, ...rest].slice(0, count);
}

export const isLive = (video: Pick<PlayableVideo, 'duration' | 'badge'>) =>
  video.badge === 'লাইভ' || video.duration === 'লাইভ';

/** Compact Bangla view count, e.g. ১২.৪ লাখ, ৮.২ হাজার */
export function formatViews(n: number): string {
  if (n >= 100000) return `${toBengaliDigits((n / 100000).toFixed(1).replace(/\.0$/, ''))} লাখ`;
  if (n >= 1000) return `${toBengaliDigits((n / 1000).toFixed(1).replace(/\.0$/, ''))} হাজার`;
  return toBengaliDigits(n);
}
