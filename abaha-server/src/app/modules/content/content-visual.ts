/**
 * The animated blocks of the article editor: chart, big numbers, tabbed
 * comparison and scroll story. Each is a `dataBlock` node holding plain data
 * ({ kind, data }); the website draws it. Like the rest of a body, whatever
 * comes in is rebuilt from what is known here. Keep in step with
 * admin/src/components/editor/visual.ts and
 * abaha-client/src/components/cms/visual/types.ts.
 */

export const VISUAL_KINDS = ["chart", "stats", "tabs", "scroll"] as const;
export type VisualKind = (typeof VISUAL_KINDS)[number];
type Raw = Record<string, unknown>;

const MAX_ROWS = 60;
const MAX_SERIES = 8;
const MAX_TABS = 8;
const MAX_STEPS = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
const list = (value: unknown, max: number): Raw[] =>
  (Array.isArray(value) ? value : []).filter((v): v is Raw => Boolean(v) && typeof v === "object" && !Array.isArray(v)).slice(0, max);
const number = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(1e15, Math.max(-1e15, value)) : null;
const pick = <T extends string>(value: unknown, allowed: readonly T[]): T => (allowed.includes(value as T) ? (value as T) : allowed[0]!);
/** 0 = automatic, 1-8 = a palette colour, 9 = grey. */
const color = (value: unknown) => (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 9 ? (value as number) : 0);
const imageId = (value: unknown) => (typeof value === "string" && UUID.test(value) ? value : null);

const heading = (d: Raw) => ({ title: text(d["title"], 300), intro: text(d["intro"], 2000), source: text(d["source"], 500) });
const series = (value: unknown) => list(value, MAX_SERIES).map((s) => ({ name: text(s["name"], 120), color: color(s["color"]) }));
const values = (value: unknown, count: number) => Array.from({ length: count }, (_, i) => number(Array.isArray(value) ? value[i] : null));

/** Clean data for one block, or null when there is nothing to draw. */
export function cleanVisual(kind: unknown, raw: unknown): { kind: VisualKind; data: Raw } | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Raw;
  switch (kind) {
    case "chart": {
      const columns = series(d["series"]);
      const rows = list(d["rows"], MAX_ROWS).map((r) => ({ label: text(r["label"], 200), color: color(r["color"]), values: values(r["values"], columns.length) }));
      if (!columns.length || !rows.length) return null;
      return { kind, data: { ...heading(d), style: pick(d["style"], ["bar", "column", "line"]), unit: text(d["unit"], 30), series: columns, rows } };
    }
    case "stats": {
      const items = list(d["items"], 8).flatMap((s) => {
        const value = number(s["value"]);
        return value === null ? [] : [{ value, prefix: text(s["prefix"], 20), suffix: text(s["suffix"], 40), label: text(s["label"], 300), color: color(s["color"]) }];
      });
      return items.length ? { kind, data: { ...heading(d), items } } : null;
    }
    case "tabs": {
      const parts = series(d["series"]);
      const tabs = list(d["tabs"], MAX_TABS).map((t) => ({
        label: text(t["label"], 80),
        text: text(t["text"], 3000),
        imageId: imageId(t["imageId"]),
        // Shares of one whole: a part can't be negative.
        values: values(t["values"], parts.length).map((v) => (v === null ? null : Math.max(0, v))),
      }));
      if (!tabs.length) return null;
      const at = number(d["markerValue"]);
      return { kind, data: { ...heading(d), unit: text(d["unit"], 30), series: parts, tabs, markerValue: at !== null && at > 0 ? at : null, markerLabel: text(d["markerLabel"], 120) } };
    }
    case "scroll": {
      const steps = list(d["steps"], MAX_STEPS)
        .map((s) => ({ imageId: imageId(s["imageId"]), alt: text(s["alt"], 500), heading: text(s["heading"], 200), text: text(s["text"], 3000) }))
        .filter((s) => s.imageId || s.heading || s.text);
      return steps.length ? { kind, data: { ...heading(d), fit: pick(d["fit"], ["contain", "cover"]), steps } } : null;
    }
    default:
      return null;
  }
}

const imageItems = (data: Raw): Raw[] => [...list(data["tabs"], MAX_TABS), ...list(data["steps"], MAX_STEPS)];

export const visualImageIds = (data: unknown): string[] =>
  data && typeof data === "object" ? imageItems(data as Raw).flatMap((item) => (typeof item["imageId"] === "string" ? [item["imageId"]] : [])) : [];

/** Adds each image's current address and size for whoever draws the block. */
export function resolveVisual(data: Raw, image: (id: string) => unknown): Raw {
  const resolve = (items: unknown) =>
    (items as Raw[]).map((item) => ({ ...item, image: typeof item["imageId"] === "string" ? (image(item["imageId"]) ?? null) : null }));
  return { ...data, ...(Array.isArray(data["tabs"]) && { tabs: resolve(data["tabs"]) }), ...(Array.isArray(data["steps"]) && { steps: resolve(data["steps"]) }) };
}

/** The words of a block, for search, reading time and plain-text readers. */
export function visualText(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const d = data as Raw;
  const lines = [d["title"], d["intro"]];
  for (const item of [...list(d["items"], 8), ...imageItems(d)]) lines.push(item["label"], item["heading"], item["text"]);
  return lines.filter((line): line is string => typeof line === "string" && Boolean(line.trim())).map((line) => line.trim());
}
