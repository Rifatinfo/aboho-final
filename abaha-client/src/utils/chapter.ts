import { toBengaliDigits } from './bengali';
import type { Chapter } from '../data/chapters';

const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

export type ChapterStatus = 'upcoming' | 'ongoing' | 'past';

const DAY = 86400000;
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

/**
 * Today's date in Bangladesh as "YYYY-MM-DD". Reading the clock is request-time
 * work under Cache Components, so call this only after `await connection()` and
 * pass the result down as `today` — never call it while a page is prerendering.
 */
export function todayInDhaka(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
}

/** `today` is "YYYY-MM-DD"; ISO dates compare correctly as strings. */
export function getStatus(ch: Chapter, today: string): ChapterStatus {
  if (today < ch.start) return 'upcoming';
  if (today <= (ch.end ?? ch.start)) return 'ongoing';
  return 'past';
}

export function daysUntil(iso: string, today: string): number {
  return Math.round((parse(iso).getTime() - parse(today).getTime()) / DAY);
}

export function formatDate(iso: string): string {
  const d = parse(iso);
  return `${toBengaliDigits(d.getUTCDate())} ${months[d.getUTCMonth()]} ${toBengaliDigits(d.getUTCFullYear())}`;
}

export function formatRange(ch: Chapter): string {
  if (!ch.end) return formatDate(ch.start);
  const s = parse(ch.start);
  return `${toBengaliDigits(s.getUTCDate())} ${months[s.getUTCMonth()]} – ${formatDate(ch.end)}`;
}

export function dayParts(iso: string): { day: string; month: string } {
  const d = parse(iso);
  return { day: toBengaliDigits(d.getUTCDate()), month: months[d.getUTCMonth()] };
}

export const statusLabel: Record<ChapterStatus, string> = {
  upcoming: 'আসন্ন',
  ongoing: 'চলমান',
  past: '',
};
