"use client";

import { useSyncExternalStore } from "react";
import { DARK_QUERY, STORAGE_KEY } from "./theme-script";

/**
 * Site theme (light / dark). The reader's choice is kept in localStorage; with
 * no choice saved the site follows the device setting. THEME_INIT_SCRIPT
 * (lib/theme-script.ts) runs in <head> before the first paint, so a dark-theme
 * reader never sees a white flash; this module keeps <html class="dark"> in
 * sync after that.
 */
export type Theme = "light" | "dark";

const CHANGE_EVENT = "abaha:theme-change";

function savedTheme(): Theme | null {
  try {
    const t = localStorage.getItem(STORAGE_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null; // storage blocked (private mode, policy)
  }
}

function currentTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function apply(theme: Theme) {
  const root = document.documentElement;
  // Drop transitions for one frame so every color flips together instead of fading one by one.
  root.classList.add("theme-switching");
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* still switch for this visit */
  }
  apply(theme);
}

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  // Follow the device setting live, until the reader picks a theme themselves.
  const onSystem = () => {
    if (!savedTheme()) apply(mq.matches ? "dark" : "light");
  };
  // Another tab changed the choice.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    const t = savedTheme();
    apply(t ?? (mq.matches ? "dark" : "light"));
  };
  mq.addEventListener("change", onSystem);
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    mq.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** The active theme. Renders as "light" on the server and during hydration. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "light");
}
