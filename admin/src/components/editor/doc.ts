import type { RichDoc, RichNode } from "@/types/cms";

/**
 * Shared rules for the article editor. The allowed values match the API's
 * allowlist (abaha-server/src/app/modules/content/content-doc.ts): anything
 * else is dropped when the article is saved.
 */

export const emptyDoc = (): RichDoc => ({ type: "doc", content: [{ type: "paragraph" }] });

export function isDocEmpty(doc: RichDoc | null | undefined): boolean {
  if (!doc?.content) return true;
  const has = (nodes: RichNode[]): boolean =>
    nodes.some((n) => (n.type === "text" ? Boolean(n.text?.trim()) : ["image", "embed", "table", "horizontalRule", "dataBlock"].includes(n.type) || has(n.content ?? [])));
  return !has(doc.content);
}

export const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "40px"] as const;

export const FONT_FAMILIES: { label: string; value: string | null }[] = [
  { label: "Default", value: null },
  { label: "Serif", value: "Georgia, serif" },
  { label: "Sans serif", value: "system-ui, sans-serif" },
  { label: "Monospace", value: "ui-monospace, monospace" },
];

/** A restrained newsroom palette built around the brand colours. */
export const TEXT_COLORS: { label: string; value: string }[] = [
  { label: "Ink", value: "#14232a" },
  { label: "Grey", value: "#5b6b72" },
  { label: "Brand", value: "#0b4a63" },
  { label: "Teal", value: "#1f8aa8" },
  { label: "Green", value: "#2f6b45" },
  { label: "Amber", value: "#9a5b0f" },
  { label: "Red", value: "#a3352b" },
  { label: "Plum", value: "#6b3f7a" },
];

export const HIGHLIGHTS: { label: string; value: string }[] = [
  { label: "Yellow", value: "#fff1a8" },
  { label: "Green", value: "#d8f0df" },
  { label: "Blue", value: "#dcedf6" },
  { label: "Brand", value: "#e6f0f3" },
  { label: "Red", value: "#fbe1de" },
  { label: "Plum", value: "#efe4f3" },
];

/**
 * Normalises what an editor typed into a link: bare domains get https://.
 * Returns null for anything that isn't a web, mail, phone, site or anchor link.
 */
export function normalizeHref(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (value.startsWith("#")) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^(mailto|tel):/i.test(value)) return value;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function httpsUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Words for reading time: whitespace-separated, so Bangla counts correctly. */
export const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;
export const readingMinutes = (words: number) => (words === 0 ? 0 : Math.max(1, Math.round(words / 200)));
