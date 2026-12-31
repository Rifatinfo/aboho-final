"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { PencilIcon, SparklesIcon, Trash2Icon } from "lucide-react";
import { cn } from "@/utils/cn";
import { ToolbarButton } from "../ui";
import { VISUAL_LABEL, vizColor, type Visual } from "../visual";

/** Asks the editor shell to open the dialog of this animated block. */
export const EDIT_VISUAL_EVENT = "rte:edit-visual";

const isVisual = (attrs: Record<string, unknown>): attrs is Visual & Record<string, unknown> =>
  typeof attrs.kind === "string" && attrs.kind in VISUAL_LABEL && Boolean(attrs.data) && typeof attrs.data === "object";

/** A still sketch of the block; the article preview shows the real, moving one. */
export function VisualSketch({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case "chart": {
      const { rows, series, style, unit } = visual.data;
      const all = rows.flatMap((r) => r.values.map((v) => Math.abs(v ?? 0)));
      const max = Math.max(...all, 0) || 1;
      const color = (s: number, r: number) => (series.length === 1 ? vizColor(rows[r]!.color || series[0]!.color, 0) : vizColor(series[s]!.color, s + 1));
      if (style === "bar")
        return (
          <ul className="space-y-1.5">
            {rows.slice(0, 8).map((row, r) => (
              <li key={r} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-[13px]">
                <span className="truncate font-bn text-ink-2">{row.label}</span>
                <span className="space-y-0.5">
                  {row.values.map((v, s) => (
                    <span key={s} className="flex items-center gap-2">
                      <span className="h-3 rounded-r-[3px]" style={{ width: `${(Math.abs(v ?? 0) / max) * 80}%`, background: color(s, r) }} />
                      <span className="tnum text-[12px] text-muted">{v === null ? "—" : `${v}${unit === "%" ? "%" : ""}`}</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
            {rows.length > 8 && <li className="text-[12px] text-muted">+ {rows.length - 8} more</li>}
          </ul>
        );
      return (
        <div>
          <div className="flex h-28 items-end gap-1 border-b border-line">
            {rows.map((row, r) => (
              <span key={r} className="flex h-full min-w-0 flex-1 items-end justify-center gap-px">
                {row.values.map((v, s) => (
                  <span key={s} className={cn("max-w-6 flex-1", style === "line" ? "rounded-full" : "rounded-t-[3px]")} style={style === "line" ? { height: 6, maxWidth: 6, marginBottom: `${(Math.abs(v ?? 0) / max) * 100}px`, background: color(s, r) } : { height: `${(Math.abs(v ?? 0) / max) * 100}%`, background: color(s, r) }} />
                ))}
              </span>
            ))}
          </div>
          <div className="mt-1 flex gap-1 font-bn text-[11px] text-muted">
            {rows.map((row, r) => (
              <span key={r} className="min-w-0 flex-1 truncate text-center">
                {row.label}
              </span>
            ))}
          </div>
        </div>
      );
    }
    case "stats":
      return (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-4 text-center font-bn">
          {visual.data.items.map((item, i) => (
            <div key={i}>
              <p className="text-2xl font-bold" style={{ color: vizColor(item.color === 9 ? 0 : item.color, 0) }}>
                {item.prefix}
                {item.value.toLocaleString("bn-BD")} {item.suffix}
              </p>
              <p className="text-[13px] text-muted">{item.label}</p>
            </div>
          ))}
        </div>
      );
    case "tabs": {
      const { tabs, series } = visual.data;
      return (
        <div className="space-y-2">
          {tabs.map((tab, t) => {
            const total = tab.values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
            return (
              <div key={t} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-[13px]">
                <span className="truncate rounded-full border border-line px-2.5 py-0.5 text-center font-bn text-ink-2">{tab.label || `Tab ${t + 1}`}</span>
                {total > 0 ? (
                  <span className="flex h-4 overflow-hidden rounded-[3px]">
                    {series.map((s, i) => (
                      <span key={i} style={{ width: `${((tab.values[i] ?? 0) / total) * 100}%`, background: vizColor(s.color, i + 1) }} />
                    ))}
                  </span>
                ) : (
                  <span className="truncate font-bn text-muted">{tab.text || (tab.image ? "Picture" : "")}</span>
                )}
              </div>
            );
          })}
        </div>
      );
    }
    case "scroll":
      return (
        <ol className="flex gap-3 overflow-x-auto pb-1">
          {visual.data.steps.map((step, i) => (
            <li key={i} className="w-36 shrink-0">
              {step.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={step.image.url} alt="" className="aspect-video w-full rounded bg-paper object-cover" />
              ) : (
                <span className="flex aspect-video items-center justify-center rounded bg-paper text-[11.5px] text-faint">Same picture</span>
              )}
              <p className="mt-1 line-clamp-2 font-bn text-[12.5px] leading-snug text-ink-2">{step.heading || step.text}</p>
            </li>
          ))}
        </ol>
      );
  }
}

function DataBlockView({ node, deleteNode, selected, editor, getPos }: ReactNodeViewProps) {
  if (!isVisual(node.attrs)) return <NodeViewWrapper />;
  const visual = { kind: node.attrs.kind, data: node.attrs.data } as Visual;
  const edit = () => {
    const pos = getPos();
    if (typeof pos === "number") editor.view.dom.dispatchEvent(new CustomEvent(EDIT_VISUAL_EVENT, { bubbles: true, detail: { pos, visual } }));
  };
  return (
    <NodeViewWrapper className="group relative my-6 clear-both" data-drag-handle>
      <div contentEditable={false} onDoubleClick={editor.isEditable ? edit : undefined} className={cn("rounded-md border border-line p-4", selected && "ring-2 ring-brand ring-offset-2")}>
        <div className="mb-3 flex min-h-7 items-center justify-between gap-2 text-[11.5px] font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <SparklesIcon className="h-3.5 w-3.5" /> {VISUAL_LABEL[visual.kind]}
          </span>
          {editor.isEditable && (
            <span className="flex items-center gap-0.5">
              <ToolbarButton label="Edit block" onClick={edit}>
                <PencilIcon />
              </ToolbarButton>
              <ToolbarButton label="Delete block" onClick={deleteNode} danger>
                <Trash2Icon />
              </ToolbarButton>
            </span>
          )}
        </div>
        {visual.data.title && <p className="mb-3 font-bn text-[17px] font-bold leading-snug text-ink">{visual.data.title}</p>}
        <VisualSketch visual={visual} />
      </div>
    </NodeViewWrapper>
  );
}

/** Chart, big numbers, tabbed comparison or scroll story: data the website draws and animates. */
export const DataBlock = Node.create({
  name: "dataBlock",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return { kind: { default: null }, data: { default: null } };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-type='data-block']",
        getAttrs: (el) => {
          try {
            const attrs = JSON.parse((el as HTMLElement).getAttribute("data-visual") ?? "") as Record<string, unknown>;
            return isVisual(attrs) ? { kind: attrs.kind, data: attrs.data } : false;
          } catch {
            return false;
          }
        },
      },
    ];
  },

  renderHTML({ node }) {
    return ["div", mergeAttributes({ "data-type": "data-block", "data-visual": JSON.stringify(node.attrs) })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(DataBlockView);
  },
});
