"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  BadgeCheckIcon,
  CalendarHeartIcon,
  ChartLineIcon,
  ClapperboardIcon,
  FileSearchIcon,
  FileTextIcon,
  FolderSearchIcon,
  ImagesIcon,
  MegaphoneIcon,
  MessageSquareQuoteIcon,
  NewspaperIcon,
  PenLineIcon,
  PlusIcon,
  SearchIcon,
  SquareStackIcon,
  TvIcon,
  VideoIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { AudioField } from "@/components/media/audio-field";
import { ImageField } from "@/components/media/media-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import type { AudioValue, FieldDef, MediaRef } from "@/types/cms";

const ICONS: Record<string, LucideIcon> = {
  Newspaper: NewspaperIcon,
  Clapperboard: ClapperboardIcon,
  Images: ImagesIcon,
  SquareStack: SquareStackIcon,
  MessageSquareQuote: MessageSquareQuoteIcon,
  PenLine: PenLineIcon,
  Video: VideoIcon,
  BadgeCheck: BadgeCheckIcon,
  Search: SearchIcon,
  Tv: TvIcon,
  ChartLine: ChartLineIcon,
  FolderSearch: FolderSearchIcon,
  FileSearch: FileSearchIcon,
  CalendarHeart: CalendarHeartIcon,
  Megaphone: MegaphoneIcon,
};

export function TypeIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? FileTextIcon;
  return <Icon className={className} />;
}

/** Editable list of strings (sources, findings, method steps…). */
export function StringListEditor({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const rows = value.length ? value : [""];
  const set = (index: number, text: string) => onChange(rows.map((r, i) => (i === index ? text : r)));
  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="tnum w-5 shrink-0 text-right text-[12px] text-faint">{index + 1}</span>
          <Input bn value={row} onChange={(e) => set(index, e.target.value)} placeholder={placeholder} />
          <Button size="icon" variant="ghost" aria-label="Remove row" onClick={() => onChange(rows.filter((_, i) => i !== index))}>
            <XIcon className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button size="sm" variant="ghost" icon={<PlusIcon className="h-4 w-4" />} onClick={() => onChange([...rows, ""])}>
        Add row
      </Button>
    </div>
  );
}

/** Editable list of small records (timeline entries, stats, comparison rows). */
export function ObjectListEditor({ fields, value, onChange }: { fields: FieldDef[]; value: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }) {
  const set = (index: number, key: string, v: unknown) => onChange(value.map((row, i) => (i === index ? { ...row, [key]: v } : row)));
  const move = (index: number, dir: -1 | 1) => {
    const t = index + dir;
    if (t < 0 || t >= value.length) return;
    const next = [...value];
    [next[index], next[t]] = [next[t]!, next[index]!];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {value.length === 0 && <p className="text-[13px] text-muted">No rows yet.</p>}
      {value.map((row, index) => (
        <div key={index} className="flex items-start gap-2 rounded-md border border-line-soft bg-paper/50 p-2">
          <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${fields.length}, minmax(0, 1fr))` }}>
            {fields.map((f) => (
              <Input key={f.key} bn aria-label={f.label} placeholder={f.label} value={String(row[f.key] ?? "")} onChange={(e) => set(index, f.key, e.target.value)} />
            ))}
          </div>
          <div className="flex shrink-0 items-center">
            <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
              <ArrowUpIcon className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === value.length - 1} onClick={() => move(index, 1)}>
              <ArrowDownIcon className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Remove row" onClick={() => onChange(value.filter((_, i) => i !== index))}>
              <XIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      <Button size="sm" variant="ghost" icon={<PlusIcon className="h-4 w-4" />} onClick={() => onChange([...value, Object.fromEntries(fields.map((f) => [f.key, ""]))])}>
        Add row
      </Button>
    </div>
  );
}

/** One type-specific field, rendered from its definition. */
export function DynamicField({
  field,
  data,
  onChange,
  images,
  onImage,
  error,
}: {
  field: FieldDef;
  data: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  images: Record<string, MediaRef>;
  onImage: (image: MediaRef) => void;
  error?: string;
}) {
  const value = data[field.key];
  const set = (v: unknown) => onChange(field.key, v);

  if (field.kind === "boolean") {
    return <Switch checked={value === true} onChange={set} label={field.label} description={field.help} />;
  }

  return (
    <Field label={field.label} required={field.required} help={field.help} error={error}>
      {(id, describedBy) => {
        const common = { id, "aria-describedby": describedBy, "aria-invalid": Boolean(error) };
        switch (field.kind) {
          case "textarea":
            return <Textarea {...common} bn rows={4} value={String(value ?? "")} onChange={(e) => set(e.target.value)} placeholder={field.placeholder} />;
          case "number":
            return <Input {...common} type="number" min={0} value={value === undefined || value === null ? "" : String(value)} onChange={(e) => set(e.target.value === "" ? "" : Number(e.target.value))} />;
          case "date":
            return <Input {...common} type="date" value={String(value ?? "")} onChange={(e) => set(e.target.value)} />;
          case "color":
            return (
              <div className="flex items-center gap-2">
                <input type="color" aria-label={field.label} value={String(value ?? "#0b4a63")} onChange={(e) => set(e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-line bg-surface p-1" />
                <Input {...common} value={String(value ?? "")} onChange={(e) => set(e.target.value)} placeholder="#0b4a63" className="font-mono" />
              </div>
            );
          case "url":
            return <Input {...common} type="url" value={String(value ?? "")} onChange={(e) => set(e.target.value)} placeholder="https://" />;
          case "select": {
            const options = field.dependsOn ? (field.optionsByParent?.[String(data[field.dependsOn] ?? "")] ?? []) : (field.options ?? []);
            return (
              <Select {...common} value={String(value ?? "")} onChange={(e) => set(e.target.value)} disabled={field.dependsOn ? !data[field.dependsOn] : false}>
                <option value="">{field.dependsOn && !data[field.dependsOn] ? "Choose the field above first" : "Choose…"}</option>
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            );
          }
          case "image":
            return (
              <div className="max-w-[220px]">
                <ImageField
                  value={typeof value === "string" ? (images[value] ?? null) : null}
                  onChange={(img) => {
                    if (img) onImage(img);
                    set(img?.id ?? "");
                  }}
                  aspect="aspect-square"
                />
              </div>
            );
          case "audio":
            return <AudioField id={common.id} describedBy={common["aria-describedby"]} value={value && typeof value === "object" ? (value as AudioValue) : null} onChange={(v) => set(v)} invalid={Boolean(error)} />;
          case "stringList":
            return <StringListEditor value={Array.isArray(value) ? (value as string[]) : []} onChange={set} />;
          case "objectList":
            return <ObjectListEditor fields={field.itemFields ?? []} value={Array.isArray(value) ? (value as Record<string, unknown>[]) : []} onChange={set} />;
          default:
            return <Input {...common} bn value={String(value ?? "")} onChange={(e) => set(e.target.value)} placeholder={field.placeholder} maxLength={field.max} />;
        }
      }}
    </Field>
  );
}
