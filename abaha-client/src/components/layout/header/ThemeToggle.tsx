"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { setTheme, useTheme } from "@/lib/theme";

/**
 * Light / dark switch in the masthead. Both icons are rendered and CSS shows the
 * right one (moon in light, sun in dark), so the icon is correct from the first
 * paint even before React hydrates.
 */
export function ThemeToggle() {
  const theme = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"}
      title={dark ? "লাইট মোড" : "ডার্ক মোড"}
      className="flex h-10 w-10 items-center justify-center rounded-md text-brand transition-colors duration-150 hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand overlay:text-white overlay:hover:bg-white/10"
    >
      <MoonIcon aria-hidden="true" className="h-5 w-5 dark:hidden" />
      <SunIcon aria-hidden="true" className="hidden h-5 w-5 dark:block" />
    </button>
  );
}
