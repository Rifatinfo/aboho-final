const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

export const toBengaliDigits = (value: number | string) => String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]!);

const fromBengaliDigits = (value: string) => value.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

/** Date parts in Bangladesh time (UTC+6, no DST). */
function dhakaParts(date: Date) {
  const d = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes() };
}

/** "৫ নভেম্বর ২০২৬" */
export function formatBnDate(date: Date): string {
  const { y, m, day } = dhakaParts(date);
  return `${toBengaliDigits(day)} ${BN_MONTHS[m]} ${toBengaliDigits(y)}`;
}

/** "৫ নভেম্বর ২০২৬, সকাল ১০:৩০" (the style the article pages use). */
export function formatBnDateTime(date: Date): string {
  const { h, min } = dhakaParts(date);
  const period = h < 4 ? "রাত" : h < 12 ? "সকাল" : h < 16 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${formatBnDate(date)}, ${period} ${toBengaliDigits(hour12)}:${toBengaliDigits(String(min).padStart(2, "0"))}`;
}

/** "২০ মিনিট আগে", "৩ ঘণ্টা আগে", "২ দিন আগে"; older than a month → the date. */
export function formatBnRelative(date: Date, now = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000));
  if (seconds < 60) return "এইমাত্র";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${toBengaliDigits(minutes)} মিনিট আগে`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${toBengaliDigits(hours)} ঘণ্টা আগে`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${toBengaliDigits(days)} দিন আগে`;
  return formatBnDate(date);
}

/** ISO date "YYYY-MM-DD" in Dhaka time. */
export function toDhakaIsoDate(date: Date): string {
  const { y, m, day } = dhakaParts(date);
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Parses the date strings used by the old static data:
 * "৫ নভেম্বর ২০২৬", "৫ নভেম্বর ২০২৬, সকাল ১০:৩০", "২০ মিনিট আগে", "২ দিন আগে".
 * Returns null when the text is not a recognisable date.
 */
export function parseBnDate(text: string, now = new Date()): Date | null {
  const value = fromBengaliDigits(text.trim());

  const relative = value.match(/^(\d+)\s*(মিনিট|ঘণ্টা|দিন|সপ্তাহ|মাস)\s*আগে/);
  if (relative) {
    const n = Number(relative[1]);
    const unitMs = { মিনিট: 60e3, ঘণ্টা: 3600e3, দিন: 86400e3, সপ্তাহ: 7 * 86400e3, মাস: 30 * 86400e3 }[
      relative[2] as "মিনিট"
    ];
    return new Date(now.getTime() - n * unitMs);
  }

  const absolute = value.match(/^(\d{1,2})\s+(\S+)\s+(\d{4})(?:,\s*(\S+)\s+(\d{1,2}):(\d{2}))?/);
  if (absolute) {
    const month = BN_MONTHS.indexOf(absolute[2]!);
    if (month < 0) return null;
    let hour = absolute[5] ? Number(absolute[5]) : 12;
    const period = absolute[4];
    if (period && ["দুপুর", "বিকেল", "সন্ধ্যা"].includes(period) && hour < 12) hour += 12;
    if (period === "রাত" && hour >= 6 && hour < 12) hour += 12;
    const minute = absolute[6] ? Number(absolute[6]) : 0;
    // Build in Dhaka time, then shift to UTC.
    return new Date(Date.UTC(Number(absolute[3]), month, Number(absolute[1]), hour - 6, minute));
  }
  return null;
}
