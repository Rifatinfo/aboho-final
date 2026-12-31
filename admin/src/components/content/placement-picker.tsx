"use client";

import { CheckIcon, LockIcon, PinIcon, Trash2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Bn } from "@/components/ui/kit";
import { Input, Switch } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import type { PlacementInput, PlacementOptionPage, PlacementOptionRoute, PlacementOptionSection } from "@/types/cms";
import { cn } from "@/utils/cn";
import { toLocalInput } from "@/utils/format";

const SOURCE_LABEL = { MANUAL: "Manual", HYBRID: "Placed + automatic", AUTO: "Automatic" } as const;

export const decodePath = (path: string) => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

/** Step 4: choose the routes (frontend URLs) the content should appear on. */
export function RoutePicker({
  pages,
  selectedRouteIds,
  onToggle,
}: {
  pages: PlacementOptionPage[];
  selectedRouteIds: string[];
  onToggle: (route: PlacementOptionRoute) => void;
}) {
  return (
    <div className="space-y-5">
      {pages.map((page) => (
        <div key={page.id}>
          <div className="mb-2 flex items-center gap-2">
            <h3 className="font-bn text-[16px] font-semibold">{page.title}</h3>
            <span className="text-[12.5px] text-muted">{page.path}</span>
            {!page.isVisible && <Badge tone="warn">Page hidden</Badge>}
            {!page.eligible && <span className="text-[12.5px] text-faint">No section here shows this kind of content</span>}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {page.routes.map((route) => {
              const selected = selectedRouteIds.includes(route.id);
              return (
                <button
                  key={route.id}
                  type="button"
                  disabled={!route.eligible && !selected}
                  onClick={() => onToggle(route)}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-start gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                    selected ? "border-brand bg-brand-soft" : route.eligible ? "border-line bg-surface hover:border-brand/60" : "cursor-not-allowed border-line-soft bg-paper opacity-60",
                  )}
                >
                  <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border", selected ? "border-brand bg-brand text-white" : "border-line")}>
                    {selected && <CheckIcon className="h-3 w-3" />}
                    {!route.eligible && !selected && <LockIcon className="h-2.5 w-2.5 text-faint" />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <Bn className="truncate text-[14.5px] font-medium">{route.label}</Bn>
                      {route.kind === "TOPIC" && <Badge tone="brand">Category</Badge>}
                    </span>
                    <span className="block truncate font-mono text-[11.5px] text-muted">{decodePath(route.path)}</span>
                    {!route.eligible && route.reason && <span className="mt-0.5 block text-[12px] text-faint">Not available: {route.reason}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionBlock({ section, placed, onToggle }: { section: PlacementOptionSection; placed: boolean; onToggle: () => void }) {
  const slots = section.maxItems;
  // A rough sense of the block's visual weight on the page.
  const height = slots === 1 ? "min-h-[84px]" : slots && slots <= 4 ? "min-h-[64px]" : "min-h-[52px]";
  const filled = section.placedCount + (placed ? 1 : 0);
  return (
    <button
      type="button"
      disabled={!section.eligible && !placed}
      onClick={onToggle}
      aria-pressed={placed}
      className={cn(
        "relative flex w-full flex-col justify-between rounded-[5px] border px-3 py-2 text-left transition-colors",
        height,
        placed ? "border-brand bg-brand text-white" : section.eligible ? "border-line bg-surface hover:border-brand hover:bg-brand-soft/60" : "cursor-not-allowed border-dashed border-line bg-paper text-faint",
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className={cn("block text-[13.5px] font-medium", placed ? "text-white" : section.eligible ? "text-ink" : "text-faint")}>{section.name}</span>
          <span className={cn("block text-[12px]", placed ? "text-white/75" : "text-muted")}>{section.layout}</span>
        </span>
        {placed ? <CheckIcon className="h-4 w-4 shrink-0" /> : !section.eligible && <LockIcon className="h-3.5 w-3.5 shrink-0" />}
      </span>
      <span className={cn("mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]", placed ? "text-white/80" : "text-muted")}>
        <span>{SOURCE_LABEL[section.source]}</span>
        {slots !== null && (
          <span className="tnum flex items-center gap-1.5">
            <span className="flex gap-0.5" aria-hidden="true">
              {Array.from({ length: Math.min(slots, 12) }, (_, i) => (
                <span key={i} className={cn("h-1.5 w-2.5 rounded-sm", i < filled ? (placed ? "bg-white" : "bg-brand") : placed ? "bg-white/30" : "bg-line")} />
              ))}
            </span>
            {Math.min(filled, slots)}/{slots} placed
          </span>
        )}
        {!section.isVisible && <span>Section hidden</span>}
        {!section.eligible && section.reason && <span className="basis-full">Not available: {section.reason}</span>}
        {section.eligible && section.isFull && !placed && <span className="basis-full text-warn">Full: placing here pushes the last item out</span>}
      </span>
    </button>
  );
}

/** Step 5: a schematic of each chosen route's page; click sections to place the content. */
export function SectionPicker({
  pages,
  selectedRouteIds,
  placements,
  onToggle,
}: {
  pages: PlacementOptionPage[];
  selectedRouteIds: string[];
  placements: PlacementInput[];
  onToggle: (route: PlacementOptionRoute, section: PlacementOptionSection) => void;
}) {
  const routes = pages.flatMap((page) => page.routes.filter((r) => selectedRouteIds.includes(r.id)).map((route) => ({ page, route })));
  if (routes.length === 0) return <p className="py-8 text-center text-[13px] text-muted">Choose at least one route in the previous step.</p>;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      {routes.map(({ page, route }) => (
        <div key={route.id} className="rounded-lg border border-line bg-paper/60">
          <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2">
            <span className="min-w-0">
              <Bn className="block truncate text-[14px] font-semibold">
                {page.title} › {route.label}
              </Bn>
              <span className="block truncate font-mono text-[11.5px] text-muted">{decodePath(route.path)}</span>
            </span>
            <Badge tone="outline">{route.sections.filter((s) => s.eligible).length} usable sections</Badge>
          </div>
          {/* The page frame: sections stacked in the order the site renders them. */}
          <div className="space-y-1.5 p-3">
            <div className="h-2.5 rounded-sm bg-line" aria-hidden="true" title="Site header" />
            {route.sections.map((section) => (
              <SectionBlock
                key={section.id}
                section={section}
                placed={placements.some((p) => p.sectionId === section.id && p.routeId === route.id)}
                onToggle={() => onToggle(route, section)}
              />
            ))}
            <div className="h-2.5 rounded-sm bg-line" aria-hidden="true" title="Site footer" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Embed URLs that play a video (the server checks the same when saving). */
const VIDEO_EMBED = /(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|tiktok\.com\/.*\/video\/|fb\.watch|facebook\.com\/.*\/(videos|watch|reel)\b|\.(mp4|webm)(\?|#|$))/i;

/** Whether a body embeds a video player; text-only sections are locked for it. */
export function docHasVideo(node: unknown): boolean {
  if (!node || typeof node !== "object") return false;
  if (Array.isArray(node)) return node.some(docHasVideo);
  const n = node as { type?: string; attrs?: { url?: unknown }; content?: unknown };
  if (n.type === "embed" && VIDEO_EMBED.test(String(n.attrs?.url ?? ""))) return true;
  return docHasVideo(n.content);
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const bnNumber = (n: number) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]!);

/**
 * Quick control for a serial section (the home সর্বশেষ list): the story's serial
 * there, 1 to N, or none. One story per serial, so taking a serial that another
 * story holds moves that one out when this is saved. `locked` (why it can't take
 * a serial, e.g. it has a video) leaves only "None".
 */
export function SerialPicker({
  pages,
  placements,
  locked = null,
  onChange,
}: {
  pages: PlacementOptionPage[];
  placements: PlacementInput[];
  locked?: string | null;
  onChange: (placements: PlacementInput[], routeId: string) => void;
}) {
  const placed = (s: PlacementOptionSection, routeId: string) => placements.some((p) => p.sectionId === s.id && p.routeId === routeId);
  const targets = pages.flatMap((page) =>
    page.routes.flatMap((route) =>
      route.sections.filter((s) => s.slots && (s.eligible || locked || placed(s, route.id))).map((section) => ({ page, route, section })),
    ),
  );
  const target = targets.find((t) => t.route.kind === "ROOT") ?? targets[0];
  if (!target) return null;
  const { route, section } = target;
  const slots = section.slots ?? [];
  const same = (p: PlacementInput) => p.sectionId === section.id && p.routeId === route.id;
  const current = placements.find(same);
  const serial = current ? current.order + 1 : null;
  const holder = serial ? slots[serial - 1] : null;

  const set = (n: number | null) => {
    const others = placements.filter((p) => !same(p));
    if (n === null) return onChange(others, route.id);
    const base = current ?? { routeId: route.id, sectionId: section.id, isPinned: true, isVisible: true, startsAt: null, endsAt: null };
    onChange([...others, { ...base, order: n - 1 }], route.id);
  };

  return (
    <div>
      <div role="radiogroup" aria-label={section.name} className="flex flex-wrap gap-1">
        {[null, ...slots.map((_, i) => i + 1)].map((n) => {
          const active = serial === n;
          const taken = n !== null && Boolean(slots[n - 1]);
          const disabled = n !== null && (Boolean(locked) || !section.eligible);
          return (
            <button
              key={n ?? "none"}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              title={n === null ? "Not in the list" : taken ? `Now: ${slots[n - 1]}` : "Free"}
              onClick={() => set(n)}
              className={cn(
                "relative flex h-9 items-center justify-center rounded-md border font-bn text-[15px] font-semibold transition-colors",
                n === null ? "px-2.5 text-[12.5px] font-medium" : "w-8",
                active
                  ? disabled
                    ? "border-danger bg-danger-soft text-danger"
                    : "border-brand bg-brand text-white"
                  : disabled
                    ? "cursor-not-allowed border-line-soft bg-paper text-faint"
                    : "border-line bg-surface text-ink hover:border-brand/60",
              )}
            >
              {n === null ? "None" : bnNumber(n)}
              {taken && !active && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className={cn("mt-2 text-[12.5px] leading-relaxed", locked || !section.eligible ? "text-danger" : "text-muted")}>
        {locked || !section.eligible ? (
          <>
            {locked ?? `Can't take a serial: ${section.reason ?? "not allowed"}.`}
            {serial !== null && " Choose None to save."}
          </>
        ) : serial === null ? (
          "Empty serials show the newest articles. Any text story can take a serial."
        ) : holder ? (
          <>
            Serial {bnNumber(serial)} now shows <Bn className="font-medium text-ink">{holder}</Bn>. Saving puts this article there instead.
          </>
        ) : (
          `Shows at serial ${bnNumber(serial)} once published.`
        )}
      </p>
      {(serial !== null || slots.some(Boolean)) && (
        <ol className="mt-2 space-y-0.5 border-t border-line-soft pt-2 text-[12px] text-muted">
          {slots.map((title, i) => (
            <li key={i} className="flex gap-2">
              <span className="w-3 shrink-0 font-bn font-semibold">{bnNumber(i + 1)}</span>
              <Bn className={cn("truncate", serial === i + 1 ? "font-medium text-brand" : !title && "text-faint")}>
                {serial === i + 1 ? "This article" : (title ?? "Newest article")}
              </Bn>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Per-placement settings: position, pin, visibility and display window. */
export function PlacementSettings({
  pages,
  placements,
  onChange,
}: {
  pages: PlacementOptionPage[];
  placements: PlacementInput[];
  onChange: (placements: PlacementInput[]) => void;
}) {
  const describe = (p: PlacementInput) => {
    for (const page of pages) {
      const route = page.routes.find((r) => r.id === p.routeId);
      const section = route?.sections.find((s) => s.id === p.sectionId);
      if (route && section) return { page, route, section };
    }
    return null;
  };
  const set = (index: number, patch: Partial<PlacementInput>) => onChange(placements.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  if (!placements.length) return <p className="text-[13px] text-muted">Not placed anywhere yet. It will only show where sections fill automatically.</p>;
  return (
    <ul className="divide-y divide-line-soft rounded-md border border-line">
      {placements.map((p, index) => {
        const info = describe(p);
        return (
          <li key={`${p.sectionId}:${p.routeId}`} className="grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="min-w-0">
              <Bn className="block truncate text-[14px] font-medium">
                {info ? `${info.page.title} › ${info.route.label}` : "Unknown route"}
              </Bn>
              <span className="block truncate text-[12.5px] text-muted">
                {info?.section.name ?? "Unknown section"}
                {info && !info.section.eligible && <span className="text-danger"> · no longer fits: {info.section.reason}</span>}
              </span>
            </div>
            <div className="order-last flex flex-wrap items-center gap-4 md:col-span-2">
              <label className="flex items-center gap-1.5 text-[12.5px] text-muted">
                Position
                <Input type="number" min={1} value={p.order + 1} onChange={(e) => set(index, { order: Math.max(0, Number(e.target.value) - 1) })} className="h-8 w-16" />
              </label>
              <button
                type="button"
                onClick={() => set(index, { isPinned: !p.isPinned })}
                aria-pressed={p.isPinned}
                className={cn("flex items-center gap-1 rounded px-2 py-1 text-[12.5px]", p.isPinned ? "bg-warn-soft text-warn" : "text-muted hover:bg-line-soft")}
              >
                <PinIcon className="h-3.5 w-3.5" /> {p.isPinned ? "Pinned" : "Pin"}
              </button>
              <Switch checked={p.isVisible} onChange={(v) => set(index, { isVisible: v })} label={<span className="text-[12.5px] font-normal">Visible</span>} />
            </div>
            <div className="order-last grid grid-cols-2 gap-2 md:col-span-2 md:max-w-lg">
              <label className="text-[12px] text-muted">
                Show from
                <Input type="datetime-local" value={toLocalInput(p.startsAt)} onChange={(e) => set(index, { startsAt: e.target.value ? new Date(e.target.value).toISOString() : null })} className="mt-0.5 h-8 text-[12.5px]" />
              </label>
              <label className="text-[12px] text-muted">
                Show until
                <Input type="datetime-local" value={toLocalInput(p.endsAt)} onChange={(e) => set(index, { endsAt: e.target.value ? new Date(e.target.value).toISOString() : null })} className="mt-0.5 h-8 text-[12.5px]" />
              </label>
            </div>
            <Button size="icon" variant="ghost" aria-label="Remove placement" onClick={() => onChange(placements.filter((_, i) => i !== index))}>
              <Trash2Icon className="h-4 w-4" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
