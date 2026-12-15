"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon, ImageIcon, InfoIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/utils/cn";
import { ToolbarButton, ToolbarSeparator } from "../ui";

export interface FigureImageAttrs {
  mediaId: string | null;
  src: string | null;
  alt: string;
  caption: string;
  credit: string;
  description: string;
  align: "left" | "center" | "right";
  width: number;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    figureImage: {
      insertImage: (attrs: Partial<FigureImageAttrs> & ({ mediaId: string } | { src: string })) => ReturnType;
    };
  }
}

/** Asks the editor shell to open the image dialog in "replace" mode. */
export const REPLACE_IMAGE_EVENT = "rte:replace-image";

const WIDTHS = [25, 50, 75, 100];

function FigureImageView({ node, updateAttributes, deleteNode, selected, editor, getPos }: ReactNodeViewProps) {
  const attrs = node.attrs as FigureImageAttrs;
  const [details, setDetails] = useState(false);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const figureRef = useRef<HTMLElement>(null);
  const editable = editor.isEditable;
  const width = dragWidth ?? attrs.width;

  const startResize = (event: ReactPointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    const figure = figureRef.current;
    const container = figure?.parentElement?.parentElement;
    if (!figure || !container) return;
    const startX = event.clientX;
    const startWidth = figure.getBoundingClientRect().width;
    const total = container.getBoundingClientRect().width;
    const direction = attrs.align === "right" ? -1 : 1;
    let latest = attrs.width;
    const move = (e: PointerEvent) => {
      const px = startWidth + (e.clientX - startX) * direction * (attrs.align === "center" ? 2 : 1);
      latest = Math.max(15, Math.min(100, Math.round((px / total) * 100)));
      setDragWidth(latest);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragWidth(null);
      updateAttributes({ width: latest });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const replace = () => {
    const pos = getPos();
    if (typeof pos === "number") editor.view.dom.dispatchEvent(new CustomEvent(REPLACE_IMAGE_EVENT, { bubbles: true, detail: { pos } }));
  };

  return (
    <NodeViewWrapper
      className={cn(
        "rte-figure relative my-6",
        attrs.align === "left" && "rte-figure-left",
        attrs.align === "right" && "rte-figure-right",
        attrs.align === "center" && "mx-auto",
      )}
      style={{ width: `${width}%` }}
      data-align={attrs.align}
    >
      <figure ref={figureRef} className="m-0" contentEditable={false}>
        <div className={cn("relative overflow-hidden rounded-sm bg-paper", selected && "ring-2 ring-brand ring-offset-2")} data-drag-handle>
          {attrs.src ? (
            // eslint-disable-next-line @next/next/no-img-element -- editor preview of a library or external image
            <img src={attrs.src} alt={attrs.alt} className="block h-auto w-full" draggable={false} />
          ) : (
            <div className="flex aspect-video items-center justify-center text-faint">
              <ImageIcon className="h-8 w-8" />
            </div>
          )}
          {editable && selected && (
            <span
              role="separator"
              aria-label="Drag to resize"
              onPointerDown={startResize}
              className={cn("absolute top-1/2 h-10 w-2 -translate-y-1/2 cursor-ew-resize rounded-full border border-white bg-brand shadow", attrs.align === "right" ? "left-1" : "right-1")}
            />
          )}
          {dragWidth !== null && <span className="absolute left-2 top-2 rounded bg-ink/80 px-1.5 py-0.5 text-[11px] text-white">{dragWidth}%</span>}
        </div>

        {editable && selected && (
          <div className="absolute -top-11 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-md border border-line bg-surface p-1 shadow-md">
            <ToolbarButton label="Align left" active={attrs.align === "left"} onClick={() => updateAttributes({ align: "left", width: attrs.width === 100 ? 50 : attrs.width })}>
              <AlignLeftIcon />
            </ToolbarButton>
            <ToolbarButton label="Centre" active={attrs.align === "center"} onClick={() => updateAttributes({ align: "center" })}>
              <AlignCenterIcon />
            </ToolbarButton>
            <ToolbarButton label="Align right" active={attrs.align === "right"} onClick={() => updateAttributes({ align: "right", width: attrs.width === 100 ? 50 : attrs.width })}>
              <AlignRightIcon />
            </ToolbarButton>
            <ToolbarSeparator />
            {WIDTHS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => updateAttributes({ width: w })}
                className={cn("h-7 rounded px-1.5 text-[12px] tabular-nums", attrs.width === w ? "bg-brand-soft font-semibold text-brand" : "text-ink-2 hover:bg-paper")}
              >
                {w}%
              </button>
            ))}
            <ToolbarSeparator />
            <ToolbarButton label="Alt text & description" active={details} onClick={() => setDetails((v) => !v)}>
              <InfoIcon />
            </ToolbarButton>
            <ToolbarButton label="Replace image" onClick={replace}>
              <RefreshCwIcon />
            </ToolbarButton>
            <ToolbarButton label="Delete image" onClick={deleteNode} danger>
              <Trash2Icon />
            </ToolbarButton>
          </div>
        )}

        {editable ? (
          <div className="mt-2 space-y-1">
            <input
              value={attrs.caption}
              onChange={(e) => updateAttributes({ caption: e.target.value })}
              placeholder="Add a caption…"
              aria-label="Image caption"
              className="w-full bg-transparent font-bn text-[13.5px] text-ink-2 placeholder:text-faint focus:outline-none"
            />
            <input
              value={attrs.credit}
              onChange={(e) => updateAttributes({ credit: e.target.value })}
              placeholder="Photo credit / source"
              aria-label="Image credit"
              className="w-full bg-transparent font-bn text-[12.5px] text-muted placeholder:text-faint focus:outline-none"
            />
            {(details || (selected && !attrs.alt)) && (
              <div className="mt-2 space-y-2 rounded-md border border-line bg-paper p-2.5">
                <label className="block text-[12px] font-medium text-ink-2">
                  Alt text <span className="font-normal text-muted">(read aloud by screen readers)</span>
                  <input
                    value={attrs.alt}
                    onChange={(e) => updateAttributes({ alt: e.target.value })}
                    placeholder="Describe what the image shows"
                    className="mt-1 h-8 w-full rounded border border-line bg-surface px-2 font-bn text-[13px] focus:border-brand focus:outline-none"
                  />
                </label>
                <label className="block text-[12px] font-medium text-ink-2">
                  Description
                  <textarea
                    value={attrs.description}
                    onChange={(e) => updateAttributes({ description: e.target.value })}
                    rows={2}
                    placeholder="Longer description or context (optional)"
                    className="mt-1 w-full rounded border border-line bg-surface px-2 py-1 font-bn text-[13px] focus:border-brand focus:outline-none"
                  />
                </label>
              </div>
            )}
          </div>
        ) : (
          (attrs.caption || attrs.credit) && (
            <figcaption className="mt-2 text-[13px] text-muted">
              {attrs.caption}
              {attrs.credit && <span className="ml-1">ছবি: {attrs.credit}</span>}
            </figcaption>
          )
        )}
      </figure>
    </NodeViewWrapper>
  );
}

/** An image block with caption, credit, alt text, description, alignment and width. */
export const FigureImage = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      mediaId: { default: null },
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
      credit: { default: "" },
      description: { default: "" },
      align: { default: "center" },
      width: { default: 100 },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure[data-type='image']",
        getAttrs: (el) => {
          const img = (el as HTMLElement).querySelector("img");
          return img ? { src: img.getAttribute("src"), alt: img.getAttribute("alt") ?? "", caption: el.querySelector("figcaption")?.textContent ?? "" } : false;
        },
      },
      {
        // Pasted images: only web images are kept (Word's file:// and data: images are dropped).
        tag: "img[src]",
        getAttrs: (el) => {
          const src = (el as HTMLElement).getAttribute("src") ?? "";
          return /^https:\/\//i.test(src) ? { src, alt: (el as HTMLElement).getAttribute("alt") ?? "" } : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const { src, alt, caption } = HTMLAttributes as FigureImageAttrs;
    return ["figure", mergeAttributes({ "data-type": "image" }), ["img", { src, alt }], ["figcaption", {}, caption ?? ""]];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureImageView);
  },

  addCommands() {
    return {
      insertImage:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { align: "center", width: 100, ...attrs } }),
    };
  },
});
