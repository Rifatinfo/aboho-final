"use client";

import { useSyncExternalStore } from "react";

const formatter = new Intl.DateTimeFormat("bn-BD", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

/** e.g. "মঙ্গলবার, ৩ নভেম্বর ২০২৬" (Intl adds a comma before the year; the design has none). */
function formatToday(): string {
  const parts = Object.fromEntries(formatter.formatToParts(new Date()).map((part) => [part.type, part.value]));
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
}

const subscribe = () => () => {};

/**
 * Today's date in Bangla. Read on the client (empty during server rendering)
 * so a prerendered page never shows the date it was built on.
 */
export function TodayDate({ className }: { className?: string }) {
  const today = useSyncExternalStore(subscribe, formatToday, () => "");
  return <p className={className}>{today}</p>;
}
