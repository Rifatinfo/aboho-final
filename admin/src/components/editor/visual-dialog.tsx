"use client";

import { ArrowDownIcon, ArrowUpIcon, BarChart3Icon, BarChartHorizontalIcon, LineChartIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { ImageField } from "@/components/media/media-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import type { MediaRef } from "@/types/cms";
import { cn } from "@/utils/cn";
import {
  MAX_ROWS,
  MAX_SERIES,
  MAX_STATS,
  MAX_STEPS,
  MAX_TABS,
  parseCells,
  parseNumber,
  showNumber,
  VISUAL_LABEL,
  VIZ_COLORS,
  VIZ_NAMES,
  vizColor,
  type ChartData,
  type Picture,
  type ScrollData,
  type Series,
  type StatsData,
  type TabsData,
  type Visual,
} from "./visual";

export type VisualDialogState = { visual: Visual; pos?: number };

const DESCRIPTION = {
  chart: "Type the numbers, or copy cells from Excel or Google Sheets and paste them into the table.",
  stats: "Large numbers that count up when the reader reaches them.",
  tabs: "The same thing seen in different ways. Readers press a tab and the coloured bar re-divides itself.",
  scroll: "A picture stays in place and changes while the reader scrolls through the text cards. Works well with maps.",
} as const;

type HeadingData = { title: string; intro: string; source: string };

/**
 * Insert or change an animated block. Numbers stay as typed text while
 * editing and are read when the block is saved. Mounted only while open.
 */
export function VisualDialog({ state, onClose, onSubmit }: { state: VisualDialogState; onClose: () => void; onSubmit: (visual: Visual) => void }) {
  const { visual, pos } = state;
  const shared = { editing: pos !== undefined, onClose };
  switch (visual.kind) {
    case "chart":
      return <ChartForm {...shared} initial={visual.data} onSubmit={(data) => onSubmit({ kind: "chart", data })} />;
    case "stats":
      return <StatsForm {...shared} initial={visual.data} onSubmit={(data) => onSubmit({ kind: "stats", data })} />;
    case "tabs":
      return <TabsForm {...shared} initial={visual.data} onSubmit={(data) => onSubmit({ kind: "tabs", data })} />;
    case "scroll":
      return <ScrollForm {...shared} initial={visual.data} onSubmit={(data) => onSubmit({ kind: "scroll", data })} />;
  }
}

type FormProps<T> = { initial: T; editing: boolean; onClose: () => void; onSubmit: (data: T) => void };

function Shell({
  kind,
  editing,
  heading,
  onHeading,
  problem,
  onClose,
  onSave,
  children,
}: {
  kind: Visual["kind"];
  editing: boolean;
  heading: HeadingData;
  onHeading: (heading: HeadingData) => void;
  /** Why it can't be saved yet. */
  problem: string | null;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  const [tried, setTried] = useState(false);
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`${editing ? "Edit" : "Insert"}: ${VISUAL_LABEL[kind]}`}
      description={DESCRIPTION[kind]}
      footer={
        <>
          {tried && problem && (
            <p role="alert" className="mr-auto text-[13px] text-danger">
              {problem}
            </p>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => (problem ? setTried(true) : onSave())}>
            {editing ? "Update" : "Insert"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Title">{(id) => <Input id={id} bn value={heading.title} maxLength={300} onChange={(e) => onHeading({ ...heading, title: e.target.value })} placeholder="Optional" />}</Field>
        <Field label="Short introduction">{(id) => <Textarea id={id} bn rows={2} value={heading.intro} maxLength={2000} onChange={(e) => onHeading({ ...heading, intro: e.target.value })} placeholder="Optional" />}</Field>
        {children}
        <Field label="Source">{(id) => <Input id={id} bn value={heading.source} maxLength={500} onChange={(e) => onHeading({ ...heading, source: e.target.value })} placeholder="Where the information comes from (optional)" />}</Field>
      </div>
    </Modal>
  );
}

const pickHeading = ({ title, intro, source }: HeadingData): HeadingData => ({ title, intro, source });
const trimHeading = (h: HeadingData): HeadingData => ({ title: h.title.trim(), intro: h.intro.trim(), source: h.source.trim() });

/**
 * A colour for a series or row, from the website's chart palette. A native
 * popover, so neither the dialog nor the scrolling grid cuts it off.
 */
function ColorPicker({ value, auto, onChange, label }: { value: number; auto: number; onChange: (value: number) => void; label: string }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const open = (button: HTMLElement) => {
    const el = menu.current;
    if (!el) return;
    const box = button.getBoundingClientRect();
    el.style.left = `${Math.min(box.left, window.innerWidth - 200)}px`;
    el.style.top = `${Math.min(box.bottom + 4, window.innerHeight - 90)}px`;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !menu.current?.matches(":popover-open")) return;
    e.preventDefault(); // close the colours, not the dialog
    menu.current.hidePopover();
  };
  return (
    <span className="shrink-0" onKeyDown={onKeyDown}>
      <button type="button" popoverTarget={id} aria-label={label} title={label} onClick={(e) => open(e.currentTarget)} className="flex h-9 w-8 items-center justify-center rounded-md hover:bg-paper focus-visible:outline-2 focus-visible:outline-focus">
        <span className="block h-4 w-4 rounded-[4px] border border-ink/15" style={{ background: vizColor(value, auto) }} />
      </button>
      <div ref={menu} id={id} popover="auto" className="fixed m-0 rounded-lg border border-line bg-surface p-2 shadow-lg">
        <div className="grid grid-cols-5 gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((slot) => {
            const name = slot === 0 ? "Automatic" : slot === 9 ? "Grey" : VIZ_NAMES[slot - 1];
            return (
              <button
                key={slot}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={value === slot}
                onClick={() => {
                  onChange(slot);
                  menu.current?.hidePopover();
                }}
                className={cn("flex h-7 w-7 items-center justify-center rounded border text-[10px] font-semibold", value === slot ? "border-ink ring-1 ring-ink" : "border-line", slot === 0 && "bg-surface text-muted")}
                style={slot === 0 ? undefined : { background: slot === 9 ? "#9aa7ac" : VIZ_COLORS[slot - 1] }}
              >
                {slot === 0 && "Auto"}
              </button>
            );
          })}
        </div>
      </div>
    </span>
  );
}

/** `id` stays with a column when others are removed, for callers that keep more about it. */
type GridColumn = { name: string; color: number; id?: number };
type GridRow = { label: string; color: number; cells: string[] };

/** A small spreadsheet: names down the side, one column per series. Paste fills it from the cell you are in. */
function DataGrid({
  columns,
  rows,
  onChange,
  rowName,
  columnName,
  colorBy,
  maxRows,
  maxColumns,
  minColumns = 1,
}: {
  columns: GridColumn[];
  rows: GridRow[];
  onChange: (columns: GridColumn[], rows: GridRow[]) => void;
  rowName: string;
  columnName: string;
  colorBy: "row" | "column";
  maxRows: number;
  maxColumns: number;
  minColumns?: number;
}) {
  const setRow = (r: number, patch: Partial<GridRow>) => onChange(columns, rows.map((row, i) => (i === r ? { ...row, ...patch } : row)));
  const setColumn = (c: number, patch: Partial<GridColumn>) => onChange(columns.map((col, i) => (i === c ? { ...col, ...patch } : col)), rows);

  /** r = -1 is the heading row, c = -1 the names column. */
  const paste = (e: ClipboardEvent<HTMLInputElement>, r: number, c: number) => {
    const cells = parseCells(e.clipboardData.getData("text/plain"));
    if (cells.length === 1 && cells[0]!.length === 1) return;
    e.preventDefault();
    const width = Math.min(maxColumns, Math.max(columns.length, c + Math.max(...cells.map((line) => line.length))));
    const height = Math.min(maxRows, Math.max(rows.length, r + cells.length));
    const nextColumns = Array.from({ length: width }, (_, i) => ({ ...(columns[i] ?? { name: "", color: 0 }) }));
    const nextRows = Array.from({ length: height }, (_, i) => ({ label: rows[i]?.label ?? "", color: rows[i]?.color ?? 0, cells: Array.from({ length: width }, (_, j) => rows[i]?.cells[j] ?? "") }));
    cells.forEach((line, dr) =>
      line.forEach((cell, dc) => {
        const row = r + dr;
        const col = c + dc;
        const value = cell.trim();
        if (row >= height || col >= width) return;
        if (row < 0) {
          if (col >= 0) nextColumns[col]!.name = value.slice(0, 120);
        } else if (col < 0) nextRows[row]!.label = value.slice(0, 200);
        else nextRows[row]!.cells[col] = value;
      }),
    );
    onChange(nextColumns, nextRows);
  };

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              <td />
              {columns.map((col, c) => (
                <th key={c} className="min-w-32 align-bottom font-normal">
                  <span className="flex items-center gap-1">
                    {colorBy === "column" && <ColorPicker label={`Colour of ${columnName.toLowerCase()} ${c + 1}`} value={col.color} auto={columns.length === 1 ? 0 : c + 1} onChange={(color) => setColumn(c, { color })} />}
                    <Input bn value={col.name} maxLength={120} onPaste={(e) => paste(e, -1, c)} onChange={(e) => setColumn(c, { name: e.target.value })} placeholder={`${columnName} ${c + 1}`} aria-label={`Name of ${columnName.toLowerCase()} ${c + 1}`} />
                    {columns.length > minColumns && (
                      <Button size="icon" variant="ghost" aria-label={`Remove ${columnName.toLowerCase()} ${c + 1}`} onClick={() => onChange(columns.filter((_, i) => i !== c), rows.map((row) => ({ ...row, cells: row.cells.filter((_, i) => i !== c) })))}>
                        <Trash2Icon className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                <th className="min-w-44 font-normal">
                  <span className="flex items-center gap-1">
                    {colorBy === "row" && <ColorPicker label={`Colour of ${rowName.toLowerCase()} ${r + 1}`} value={row.color} auto={columns.length === 1 ? 0 : r + 1} onChange={(color) => setRow(r, { color })} />}
                    <Input bn value={row.label} maxLength={200} onPaste={(e) => paste(e, r, -1)} onChange={(e) => setRow(r, { label: e.target.value })} placeholder={`${rowName} ${r + 1}`} aria-label={`Name of ${rowName.toLowerCase()} ${r + 1}`} />
                  </span>
                </th>
                {columns.map((_, c) => {
                  const cell = row.cells[c] ?? "";
                  const bad = Boolean(cell.trim()) && parseNumber(cell) === null;
                  return (
                    <td key={c}>
                      <Input
                        bn
                        inputMode="decimal"
                        value={cell}
                        aria-invalid={bad}
                        title={bad ? "This isn't a number" : undefined}
                        onPaste={(e) => paste(e, r, c)}
                        onChange={(e) => setRow(r, { cells: columns.map((_, i) => (i === c ? e.target.value : (row.cells[i] ?? ""))) })}
                        placeholder="0"
                        aria-label={`Number for ${row.label || `${rowName.toLowerCase()} ${r + 1}`}, ${columns[c]!.name || `${columnName.toLowerCase()} ${c + 1}`}`}
                      />
                    </td>
                  );
                })}
                <td>
                  {rows.length > 1 && (
                    <Button size="icon" variant="ghost" aria-label={`Remove ${rowName.toLowerCase()} ${r + 1}`} onClick={() => onChange(columns, rows.filter((_, i) => i !== r))}>
                      <Trash2Icon className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex gap-2">
        <Button size="sm" icon={<PlusIcon className="h-3.5 w-3.5" />} disabled={rows.length >= maxRows} onClick={() => onChange(columns, [...rows, { label: "", color: 0, cells: columns.map(() => "") }])}>
          {rowName}
        </Button>
        <Button size="sm" icon={<PlusIcon className="h-3.5 w-3.5" />} disabled={columns.length >= maxColumns} onClick={() => onChange([...columns, { name: "", color: 0 }], rows.map((row) => ({ ...row, cells: [...row.cells, ""] })))}>
          {columnName}
        </Button>
      </div>
    </div>
  );
}

const badCell = (rows: GridRow[]) => rows.some((row) => row.cells.some((cell) => cell.trim() && parseNumber(cell) === null));

const STYLES = [
  { key: "bar", label: "Bars", icon: <BarChartHorizontalIcon className="h-4 w-4" />, hint: "Best for comparing names" },
  { key: "column", label: "Columns", icon: <BarChart3Icon className="h-4 w-4" />, hint: "A few years or groups" },
  { key: "line", label: "Line", icon: <LineChartIcon className="h-4 w-4" />, hint: "Change over time" },
] as const;

function ChartForm({ initial, editing, onClose, onSubmit }: FormProps<ChartData>) {
  const [heading, setHeading] = useState(pickHeading(initial));
  const [style, setStyle] = useState(initial.style);
  const [unit, setUnit] = useState(initial.unit);
  const [columns, setColumns] = useState<GridColumn[]>(initial.series);
  const [rows, setRows] = useState<GridRow[]>(initial.rows.map((r) => ({ label: r.label, color: r.color, cells: r.values.map(showNumber) })));

  const used = rows.filter((r) => r.label.trim() || r.cells.some((c) => c.trim()));
  const problem = badCell(used)
    ? "Some cells aren't numbers. They are marked in red."
    : !used.some((r) => r.cells.some((c) => c.trim()))
      ? "Enter at least one number."
      : columns.length > 1 && columns.some((c) => !c.name.trim())
        ? "Give every column a name."
        : null;

  return (
    <Shell
      kind="chart"
      editing={editing}
      heading={heading}
      onHeading={setHeading}
      problem={problem}
      onClose={onClose}
      onSave={() =>
        onSubmit({
          ...trimHeading(heading),
          style,
          unit: unit.trim(),
          series: columns.map((c) => ({ ...c, name: c.name.trim() })),
          rows: used.map((r) => ({ label: r.label.trim(), color: r.color, values: columns.map((_, i) => parseNumber(r.cells[i] ?? "")) })),
        })
      }
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chart type">
        {STYLES.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={style === s.key}
            onClick={() => setStyle(s.key)}
            className={cn("flex min-w-40 flex-1 items-center gap-3 rounded-md border px-3 py-2 text-left", style === s.key ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-2 hover:border-brand/50")}
          >
            {s.icon}
            <span>
              <span className="block text-[13.5px] font-medium">{s.label}</span>
              <span className="block text-[12px] text-muted">{s.hint}</span>
            </span>
          </button>
        ))}
      </div>
      <DataGrid
        columns={columns}
        rows={rows}
        onChange={(c, r) => {
          setColumns(c);
          setRows(r);
        }}
        rowName="Row"
        columnName="Column"
        colorBy={columns.length === 1 && style !== "line" ? "row" : "column"}
        maxRows={MAX_ROWS}
        maxColumns={MAX_SERIES}
      />
      <Field label="Unit" help="Shown after each number, such as % or জন.">
        {(id, d) => <Input id={id} aria-describedby={d} bn className="w-40" value={unit} maxLength={30} onChange={(e) => setUnit(e.target.value)} />}
      </Field>
    </Shell>
  );
}

/** One entry of a list, with move and remove buttons. */
function Entry({ title, index, count, onMove, onRemove, children }: { title: string; index: number; count: number; onMove: (dir: -1 | 1) => void; onRemove?: () => void; children: ReactNode }) {
  return (
    <section aria-label={`${title} ${index + 1}`} className="rounded-md border border-line p-3">
      <header className="mb-2 flex items-center justify-between">
        <span className="text-[12.5px] font-semibold text-muted">
          {title} {index + 1}
        </span>
        <span className="flex">
          <Button size="icon" variant="ghost" aria-label={`Move ${title.toLowerCase()} ${index + 1} up`} disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUpIcon className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" aria-label={`Move ${title.toLowerCase()} ${index + 1} down`} disabled={index === count - 1} onClick={() => onMove(1)}>
            <ArrowDownIcon className="h-3.5 w-3.5" />
          </Button>
          {onRemove && (
            <Button size="icon" variant="ghost" aria-label={`Remove ${title.toLowerCase()} ${index + 1}`} onClick={onRemove}>
              <Trash2Icon className="h-3.5 w-3.5" />
            </Button>
          )}
        </span>
      </header>
      {children}
    </section>
  );
}

function useList<T extends object>(initial: (T & { key?: never })[]) {
  const [state, setState] = useState(() => ({ next: initial.length, items: initial.map((item, key) => ({ ...item, key })) as (T & { key: number })[] }));
  return {
    items: state.items,
    set: (key: number, patch: Partial<T>) => setState((s) => ({ ...s, items: s.items.map((item) => (item.key === key ? { ...item, ...patch } : item)) })),
    add: (item: T) => setState((s) => ({ next: s.next + 1, items: [...s.items, { ...item, key: s.next }] })),
    remove: (key: number) => setState((s) => ({ ...s, items: s.items.filter((item) => item.key !== key) })),
    move: (index: number, dir: -1 | 1) =>
      setState((s) => {
        const items = [...s.items];
        [items[index], items[index + dir]] = [items[index + dir]!, items[index]!];
        return { ...s, items };
      }),
  };
}

type StatDraft = { value: string; prefix: string; suffix: string; label: string; color: number };
const blankStat: StatDraft = { value: "", prefix: "", suffix: "", label: "", color: 0 };

function StatsForm({ initial, editing, onClose, onSubmit }: FormProps<StatsData>) {
  const [heading, setHeading] = useState(pickHeading(initial));
  const list = useList<StatDraft>(initial.items.length ? initial.items.map((i) => ({ ...i, value: showNumber(i.value) })) : [blankStat, blankStat, blankStat]);
  const used = list.items.filter((i) => i.value.trim() || i.label.trim());
  const problem = !used.length ? "Enter at least one number." : used.some((i) => parseNumber(i.value) === null) ? "Every item needs a number (only digits; put words before or after it)." : null;

  return (
    <Shell
      kind="stats"
      editing={editing}
      heading={heading}
      onHeading={setHeading}
      problem={problem}
      onClose={onClose}
      onSave={() => onSubmit({ ...trimHeading(heading), items: used.map((i) => ({ value: parseNumber(i.value)!, prefix: i.prefix, suffix: i.suffix.trim(), label: i.label.trim(), color: i.color })) })}
    >
      <div className="space-y-3">
        {list.items.map((item, i) => (
          <Entry key={item.key} title="Number" index={i} count={list.items.length} onMove={(dir) => list.move(i, dir)} onRemove={list.items.length > 1 ? () => list.remove(item.key) : undefined}>
            <div className="flex flex-wrap items-end gap-2">
              <ColorPicker label={`Colour of number ${i + 1}`} value={item.color} auto={0} onChange={(color) => list.set(item.key, { color })} />
              <Input bn className="w-20" value={item.prefix} maxLength={20} onChange={(e) => list.set(item.key, { prefix: e.target.value })} placeholder="৳" aria-label="Before the number" />
              <Input bn className="w-32" inputMode="decimal" value={item.value} aria-invalid={Boolean(item.value.trim()) && parseNumber(item.value) === null} onChange={(e) => list.set(item.key, { value: e.target.value })} placeholder="৬০৯১" aria-label="Number" />
              <Input bn className="w-24" value={item.suffix} maxLength={40} onChange={(e) => list.set(item.key, { suffix: e.target.value })} placeholder="জন" aria-label="After the number" />
              <Input bn className="w-full sm:w-64" value={item.label} maxLength={300} onChange={(e) => list.set(item.key, { label: e.target.value })} placeholder="What it means" aria-label="What the number means" />
            </div>
          </Entry>
        ))}
        <Button size="sm" icon={<PlusIcon className="h-3.5 w-3.5" />} disabled={list.items.length >= MAX_STATS} onClick={() => list.add(blankStat)}>
          Number
        </Button>
      </div>
    </Shell>
  );
}

const toPicture = (media: MediaRef | null): Picture | null => media && { id: media.id, url: media.url, alt: media.alt, width: media.width, height: media.height };
const toMedia = (picture: Picture | null): MediaRef | null => picture && { ...picture, caption: null };

type TabDraft = { label: string; text: string; image: Picture | null; cells: string[] };

function TabsForm({ initial, editing, onClose, onSubmit }: FormProps<TabsData>) {
  const [heading, setHeading] = useState(pickHeading(initial));
  const [unit, setUnit] = useState(initial.unit);
  const [marker, setMarker] = useState(showNumber(initial.markerValue));
  const [markerLabel, setMarkerLabel] = useState(initial.markerLabel);
  const [parts, setParts] = useState<Series[]>(initial.series.length ? initial.series : [0, 1, 2].map(() => ({ name: "", color: 0 })));
  const [tabs, setTabs] = useState<TabDraft[]>(initial.tabs.map((t) => ({ label: t.label, text: t.text, image: t.image, cells: t.values.map(showNumber) })));

  // The grid shows parts down the side and tabs across.
  const rows: GridRow[] = parts.map((p, r) => ({ label: p.name, color: p.color, cells: tabs.map((t) => t.cells[r] ?? "") }));
  const used = parts.map((p, r) => ({ ...p, r })).filter(({ name, r }) => name.trim() || tabs.some((t) => t.cells[r]?.trim()));
  const setTab = (i: number, patch: Partial<TabDraft>) => setTabs(tabs.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  const problem = badCell(rows)
    ? "Some cells aren't numbers. They are marked in red."
    : tabs.some((t) => !t.label.trim())
      ? "Give every tab a name."
      : used.some((p) => !p.name.trim())
        ? "Give every part a name."
        : marker.trim() && parseNumber(marker) === null
          ? "The marker line needs a number."
          : !used.length && !tabs.some((t) => t.text.trim() || t.image)
            ? "Add numbers, text or a picture to the tabs."
            : null;

  return (
    <Shell
      kind="tabs"
      editing={editing}
      heading={heading}
      onHeading={setHeading}
      problem={problem}
      onClose={onClose}
      onSave={() =>
        onSubmit({
          ...trimHeading(heading),
          unit: unit.trim(),
          series: used.map(({ name, color, r }) => ({ name: name.trim(), color: color || r + 1 })),
          tabs: tabs.map((t) => ({ label: t.label.trim(), text: t.text.trim(), imageId: t.image?.id ?? null, image: t.image, values: used.map(({ r }) => parseNumber(t.cells[r] ?? "")) })),
          markerValue: parseNumber(marker),
          markerLabel: markerLabel.trim(),
        })
      }
    >
      <DataGrid
        columns={tabs.map((t, id) => ({ name: t.label, color: 0, id }))}
        rows={rows}
        onChange={(columns, next) => {
          setParts(next.map((r) => ({ name: r.label, color: r.color })));
          setTabs(
            columns.map((c, i) => {
              const before = c.id === undefined ? undefined : tabs[c.id];
              return { label: c.name, text: before?.text ?? "", image: before?.image ?? null, cells: next.map((r) => r.cells[i] ?? "") };
            }),
          );
        }}
        rowName="Part"
        columnName="Tab"
        colorBy="row"
        maxRows={MAX_SERIES}
        maxColumns={MAX_TABS}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Unit">{(id) => <Input id={id} bn value={unit} maxLength={30} onChange={(e) => setUnit(e.target.value)} placeholder="আসন" />}</Field>
        <Field label="Marker line at">{(id) => <Input id={id} bn inputMode="decimal" value={marker} onChange={(e) => setMarker(e.target.value)} placeholder="Optional, e.g. ৫১" />}</Field>
        <Field label="Marker name">{(id) => <Input id={id} bn value={markerLabel} maxLength={120} onChange={(e) => setMarkerLabel(e.target.value)} placeholder="সংখ্যাগরিষ্ঠতা" />}</Field>
      </div>
      <div className="space-y-3">
        {tabs.map((tab, i) => (
          <section key={i} className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-[1fr_11rem]">
            <Field label={`Text for “${tab.label || `Tab ${i + 1}`}”`}>{(id) => <Textarea id={id} bn rows={4} value={tab.text} maxLength={3000} onChange={(e) => setTab(i, { text: e.target.value })} placeholder="Optional" />}</Field>
            <ImageField value={toMedia(tab.image)} onChange={(m) => setTab(i, { image: toPicture(m) })} label="Picture (optional)" />
          </section>
        ))}
      </div>
    </Shell>
  );
}

type StepDraft = { image: Picture | null; alt: string; heading: string; text: string };
const blankStep: StepDraft = { image: null, alt: "", heading: "", text: "" };

function ScrollForm({ initial, editing, onClose, onSubmit }: FormProps<ScrollData>) {
  const [heading, setHeading] = useState(pickHeading(initial));
  const [fit, setFit] = useState(initial.fit);
  const list = useList<StepDraft>(initial.steps.length ? initial.steps.map(({ image, alt, heading: h, text }) => ({ image, alt, heading: h, text })) : [blankStep, blankStep]);
  const used = list.items.filter((s) => s.image || s.heading.trim() || s.text.trim());
  const problem = !used.some((s) => s.image) ? "Add at least one picture." : null;

  return (
    <Shell
      kind="scroll"
      editing={editing}
      heading={heading}
      onHeading={setHeading}
      problem={problem}
      onClose={onClose}
      onSave={() => onSubmit({ ...trimHeading(heading), fit, steps: used.map((s) => ({ imageId: s.image?.id ?? null, image: s.image, alt: s.alt.trim(), heading: s.heading.trim(), text: s.text.trim() })) })}
    >
      <div className="flex gap-2" role="group" aria-label="How pictures fit">
        <Button size="sm" variant={fit === "contain" ? "primary" : "subtle"} aria-pressed={fit === "contain"} onClick={() => setFit("contain")}>
          Show whole picture (maps)
        </Button>
        <Button size="sm" variant={fit === "cover" ? "primary" : "subtle"} aria-pressed={fit === "cover"} onClick={() => setFit("cover")}>
          Fill the frame (photos)
        </Button>
      </div>
      <div className="space-y-3">
        {list.items.map((step, i) => (
          <Entry key={step.key} title="Step" index={i} count={list.items.length} onMove={(dir) => list.move(i, dir)} onRemove={list.items.length > 1 ? () => list.remove(step.key) : undefined}>
            <div className="grid gap-3 sm:grid-cols-[13rem_1fr]">
              <div className="space-y-2">
                <ImageField value={toMedia(step.image)} onChange={(m) => list.set(step.key, { image: toPicture(m) })} label={i ? "Picture (empty = keep the last)" : "Picture"} />
                {step.image && <Input bn value={step.alt} maxLength={500} onChange={(e) => list.set(step.key, { alt: e.target.value })} placeholder="Describe the picture" aria-label="Picture description" />}
              </div>
              <div className="space-y-2">
                <Input bn value={step.heading} maxLength={200} onChange={(e) => list.set(step.key, { heading: e.target.value })} placeholder="Card title (optional)" aria-label="Card title" />
                <Textarea bn rows={4} value={step.text} maxLength={3000} onChange={(e) => list.set(step.key, { text: e.target.value })} placeholder="Card text" aria-label="Card text" />
              </div>
            </div>
          </Entry>
        ))}
        <Button size="sm" icon={<PlusIcon className="h-3.5 w-3.5" />} disabled={list.items.length >= MAX_STEPS} onClick={() => list.add(blankStep)}>
          Step
        </Button>
      </div>
    </Shell>
  );
}
