// Shared by the root layout (server) and lib/theme.ts (client), so no "use client" here.
export const STORAGE_KEY = "abaha-theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Inlined into <head> by the root layout: sets <html class="dark"> before the first paint. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}");var d=t?t==="dark":window.matchMedia("${DARK_QUERY}").matches;var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;
