import type { MediaRef } from "@/types/cms";

/**
 * The animated blocks: plain data the website draws. The API rebuilds it from
 * the same shapes and limits (abaha-server content-visual.ts).
 */

export type VisualKind = "chart" | "stats" | "tabs" | "scroll";
export const MAX_SERIES = 8;
export const MAX_ROWS = 60;
export const MAX_STATS = 8;
export const MAX_TABS = 8;
export const MAX_STEPS = 20;

export interface Series {
  name: string;
  /** 0 = automatic, 1-8 = palette colour, 9 = grey. */
  color: number;
}
interface Heading {
  title: string;
  intro: string;
  source: string;
}
export type Picture = Pick<MediaRef, "id" | "url" | "alt" | "width" | "height">;
export interface ChartData extends Heading {
  style: "bar" | "column" | "line";
  unit: string;
  series: Series[];
  rows: { label: string; color: number; values: (number | null)[] }[];
}
export interface StatsData extends Heading {
  items: { value: number; prefix: string; suffix: string; label: string; color: number }[];
}
export interface TabsData extends Heading {
  unit: string;
  series: Series[];
  tabs: { label: string; text: string; imageId: string | null; image: Picture | null; values: (number | null)[] }[];
  markerValue: number | null;
  markerLabel: string;
}
export interface ScrollData extends Heading {
  fit: "contain" | "cover";
  steps: { imageId: string | null; image: Picture | null; alt: string; heading: string; text: string }[];
}
export type Visual =
  | { kind: "chart"; data: ChartData }
  | { kind: "stats"; data: StatsData }
  | { kind: "tabs"; data: TabsData }
  | { kind: "scroll"; data: ScrollData };

export const VISUAL_LABEL: Record<VisualKind, string> = { chart: "Chart", stats: "Big numbers", tabs: "Tabbed comparison", scroll: "Scroll story" };

/** The website's chart colours (light theme): abaha-client globals.css --viz-1…8. */
export const VIZ_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
export const VIZ_NAMES = ["Blue", "Orange", "Aqua", "Yellow", "Pink", "Green", "Violet", "Red"];
export const vizColor = (choice: number, auto: number) => {
  const slot = choice || auto;
  return slot === 0 ? "var(--brand)" : slot === 9 ? "#9aa7ac" : VIZ_COLORS[slot - 1]!;
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Reads "৬,০৯১", "42.5%" or "1200"; null when there is no number in it. */
export function parseNumber(input: string): number | null {
  const plain = input
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[−–]/g, "-")
    .replace(/[,\s%]/g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(plain)) return null;
  const value = Number(plain);
  return Number.isFinite(value) ? value : null;
}

export const showNumber = (value: number | null) => (value === null ? "" : String(value));

/** Cells copied from Excel or Google Sheets. */
export const parseCells = (text: string) =>
  text
    .replace(/\r/g, "")
    .replace(/\n+$/, "")
    .split("\n")
    .map((line) => line.split("\t"));

const heading = { title: "", intro: "", source: "" };

export function blankVisual(kind: VisualKind): Visual {
  switch (kind) {
    case "chart":
      return { kind, data: { ...heading, style: "bar", unit: "", series: [{ name: "", color: 0 }], rows: [0, 1, 2].map(() => ({ label: "", color: 0, values: [null] })) } };
    case "stats":
      return { kind, data: { ...heading, items: [] } };
    case "tabs":
      return { kind, data: { ...heading, unit: "", series: [], tabs: [0, 1].map(() => ({ label: "", text: "", imageId: null, image: null, values: [] })), markerValue: null, markerLabel: "" } };
    case "scroll":
      return { kind, data: { ...heading, fit: "contain", steps: [] } };
  }
}

export const visualTitle = (visual: Visual) => visual.data.title.trim();
