/** Data of the editor's animated blocks (abaha-server content-visual.ts builds and cleans it). */

export interface VisualImage {
  id: string;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}
export interface VisualSeries {
  name: string;
  /** 0 = automatic, 1-8 = palette colour, 9 = grey. */
  color: number;
}
interface VisualHeading {
  title: string;
  intro: string;
  source: string;
}
export interface ChartData extends VisualHeading {
  style: "bar" | "column" | "line";
  unit: string;
  series: VisualSeries[];
  rows: { label: string; color: number; values: (number | null)[] }[];
}
export interface StatsData extends VisualHeading {
  items: { value: number; prefix: string; suffix: string; label: string; color: number }[];
}
export interface TabsData extends VisualHeading {
  unit: string;
  series: VisualSeries[];
  tabs: { label: string; text: string; values: (number | null)[]; image?: VisualImage | null }[];
  markerValue: number | null;
  markerLabel: string;
}
export interface ScrollData extends VisualHeading {
  fit: "contain" | "cover";
  steps: { heading: string; text: string; alt: string; image?: VisualImage | null }[];
}
