"use client";

import type { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BarChart3Icon,
  CodeXmlIcon,
  CopyIcon,
  GalleryVerticalEndIcon,
  GripVerticalIcon,
  HashIcon,
  Heading2Icon,
  Heading3Icon,
  ImagePlusIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  PilcrowIcon,
  PlusIcon,
  QuoteIcon,
  Share2Icon,
  SquareStackIcon,
  TableIcon,
  TableRowsSplitIcon,
  TextQuoteIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react";
import type { EditorView } from "@tiptap/pm/view";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/utils/cn";
import { BLOCK_TYPES, deleteBlock, duplicateBlock, moveBlock, setBlock, type BlockKind } from "./blocks";
import type { VisualKind } from "./visual";
import { MenuDivider, MenuItem, MenuLabel } from "./ui";

export type InsertKind = BlockKind | "image" | "video" | "embed" | "table" | "divider" | "animatedTable" | "animatedQuote" | VisualKind;

/** Blocks that move on the website. Also in the toolbar's insert menu. */
export const ANIMATED_ITEMS: { key: InsertKind; label: string; icon: ReactNode; hint: string }[] = [
  { key: "chart", label: "Chart", icon: <BarChart3Icon />, hint: "Bars, line" },
  { key: "stats", label: "Big numbers", icon: <HashIcon />, hint: "Count up" },
  { key: "tabs", label: "Tabbed comparison", icon: <SquareStackIcon />, hint: "Tabs + bar" },
  { key: "scroll", label: "Scroll story", icon: <GalleryVerticalEndIcon />, hint: "Map or photos" },
  { key: "animatedTable", label: "Animated table", icon: <TableRowsSplitIcon />, hint: "3 × 3" },
  { key: "animatedQuote", label: "Animated quote", icon: <TextQuoteIcon />, hint: "Large highlight" },
];

const INSERT_ITEMS: { key: InsertKind; label: string; icon: ReactNode; hint: string }[] = [
  { key: "paragraph", label: "Paragraph", icon: <PilcrowIcon />, hint: "Plain text" },
  { key: "h2", label: "Heading", icon: <Heading2Icon />, hint: "Section title" },
  { key: "h3", label: "Subheading", icon: <Heading3Icon />, hint: "Smaller title" },
  { key: "image", label: "Image", icon: <ImagePlusIcon />, hint: "Upload or link" },
  { key: "blockquote", label: "Quote", icon: <QuoteIcon />, hint: "Quoted passage" },
  { key: "pullQuote", label: "Pull quote", icon: <TextQuoteIcon />, hint: "Large highlight" },
  { key: "bulletList", label: "Bulleted list", icon: <ListIcon />, hint: "• • •" },
  { key: "orderedList", label: "Numbered list", icon: <ListOrderedIcon />, hint: "1. 2. 3." },
  { key: "video", label: "Video", icon: <VideoIcon />, hint: "YouTube, Vimeo…" },
  { key: "table", label: "Table", icon: <TableIcon />, hint: "3 × 3" },
  { key: "embed", label: "Embed", icon: <Share2Icon />, hint: "Social post" },
  { key: "divider", label: "Divider", icon: <MinusIcon />, hint: "Section break" },
  { key: "codeBlock", label: "Code block", icon: <CodeXmlIcon />, hint: "Monospace" },
];

const TEXT_KINDS = new Set(["paragraph", "heading", "blockquote", "pullQuote", "codeBlock", "bulletList", "orderedList"]);

type Hover = { pos: number; top: number; type: string; empty: boolean };

/**
 * The gutter beside the block under the pointer: "+" opens the insert menu
 * (adding a new block after this one), the grip opens the block menu (turn
 * into, move, duplicate, delete) and drags the block to a new place.
 */
export function BlockHandle({ editor, container, onInsert }: { editor: Editor; container: RefObject<HTMLDivElement | null>; onInsert: (kind: InsertKind) => void }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const [menu, setMenu] = useState<"insert" | "block" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const frozen = menu !== null;


  useEffect(() => {
    const wrap = container.current;
    if (!wrap) return;
    const onMove = (e: MouseEvent) => {
      if (frozen || !editor.isEditable) return;
      setHover(locate(editor, wrap, e.clientY));
    };
    const onLeave = (e: MouseEvent) => {
      if (frozen || (e.relatedTarget instanceof Node && wrap.contains(e.relatedTarget))) return;
      setHover(null);
    };
    wrap.addEventListener("mousemove", onMove);
    wrap.addEventListener("mouseleave", onLeave);
    return () => {
      wrap.removeEventListener("mousemove", onMove);
      wrap.removeEventListener("mouseleave", onLeave);
    };
  }, [container, editor, frozen]);

  // Hide while typing; positions shift as text changes.
  useEffect(() => {
    const onUpdate = () => {
      if (!frozen) setHover(null);
    };
    editor.on("update", onUpdate);
    return () => {
      editor.off("update", onUpdate);
    };
  }, [editor, frozen]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(null);
        editor.commands.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>("button")?.focus());
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu, editor]);

  if (!hover) return null;

  const close = () => setMenu(null);

  const insert = (kind: InsertKind) => {
    close();
    const node = editor.state.doc.nodeAt(hover.pos);
    if (!node) return;
    // Reuse an empty paragraph; otherwise add a new one after this block.
    if (hover.empty) {
      editor.chain().focus().setTextSelection(hover.pos + 1).run();
    } else {
      const after = hover.pos + node.nodeSize;
      editor.chain().insertContentAt(after, { type: "paragraph" }).setTextSelection(after + 1).focus().run();
    }
    setHover(null);
    onInsert(kind);
  };

  const blockAction = (fn: () => void) => {
    close();
    fn();
    setHover(null);
  };

  const selectBlock = () => {
    const node = editor.state.doc.nodeAt(hover.pos);
    if (!node) return;
    const sel = node.isTextblock ? TextSelection.create(editor.state.doc, hover.pos + 1, hover.pos + node.nodeSize - 1) : NodeSelection.create(editor.state.doc, hover.pos);
    editor.view.dispatch(editor.state.tr.setSelection(sel));
  };


  const handleBtn = "flex h-7 w-6 items-center justify-center rounded-md text-faint transition-colors hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-focus [&_svg]:h-4 [&_svg]:w-4";

  return (
    <div className="absolute left-1 z-20 flex items-center" style={{ top: hover.top }} ref={menuRef} contentEditable={false}>
      <button type="button" aria-label="Insert a block below" title="Insert a block" aria-haspopup="menu" aria-expanded={menu === "insert"} onMouseDown={(e) => e.preventDefault()} onClick={() => setMenu(menu === "insert" ? null : "insert")} className={handleBtn}>
        <PlusIcon />
      </button>
      <button
        type="button"
        aria-label="Block options (drag to move)"
        title="Drag to move · click for options"
        aria-haspopup="menu"
        aria-expanded={menu === "block"}
        draggable
        onDragStart={(e) => startBlockDrag(editor.view, hover.pos, e)}
        onDragEnd={() => setHover(null)}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => {
          selectBlock();
          setMenu(menu === "block" ? null : "block");
        }}
        className={cn(handleBtn, "cursor-grab active:cursor-grabbing")}
      >
        <GripVerticalIcon />
      </button>

      {menu === "insert" && (
        <div role="menu" aria-label="Insert block" className="absolute left-0 top-full z-50 mt-1 max-h-[60vh] w-64 overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg" onKeyDown={arrowKeys}>
          <MenuLabel>Insert below</MenuLabel>
          {INSERT_ITEMS.map((item) => (
            <MenuItem key={item.key} icon={item.icon} label={item.label} hint={item.hint} onSelect={() => insert(item.key)} />
          ))}
          <MenuDivider />
          <MenuLabel>Animated</MenuLabel>
          {ANIMATED_ITEMS.map((item) => (
            <MenuItem key={item.key} icon={item.icon} label={item.label} hint={item.hint} onSelect={() => insert(item.key)} />
          ))}
        </div>
      )}

      {menu === "block" && (
        <div role="menu" aria-label="Block options" className="absolute left-0 top-full z-50 mt-1 max-h-[60vh] w-60 overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg" onKeyDown={arrowKeys}>
          {TEXT_KINDS.has(hover.type) && (
            <>
              <MenuLabel>Turn into</MenuLabel>
              {BLOCK_TYPES.map((b) => (
                <MenuItem key={b.key} icon={b.icon} label={b.label} onSelect={() => blockAction(() => setBlock(editor, b.key))} />
              ))}
              <MenuDivider />
            </>
          )}
          <MenuItem icon={<ArrowUpIcon />} label="Move up" hint="Alt+Shift+↑" onSelect={() => blockAction(() => moveBlock(editor, hover.pos, -1))} />
          <MenuItem icon={<ArrowDownIcon />} label="Move down" hint="Alt+Shift+↓" onSelect={() => blockAction(() => moveBlock(editor, hover.pos, 1))} />
          <MenuItem icon={<CopyIcon />} label="Duplicate" onSelect={() => blockAction(() => duplicateBlock(editor, hover.pos))} />
          <MenuDivider />
          <MenuItem icon={<Trash2Icon />} label="Delete" danger onSelect={() => blockAction(() => deleteBlock(editor, hover.pos))} />
        </div>
      )}
    </div>
  );
}

/** The top-level block beside the pointer, and where its handle goes. */
function locate(editor: Editor, wrap: HTMLElement, clientY: number): Hover | null {
  if (editor.isDestroyed) return null;
  const children = Array.from(editor.view.dom.children) as HTMLElement[];
  const el = children.find((child) => {
    const rect = child.getBoundingClientRect();
    return clientY >= rect.top - 6 && clientY <= rect.bottom + 6;
  });
  if (!el) return null;
  let pos: number;
  try {
    pos = editor.view.posAtDOM(el, 0);
  } catch {
    return null;
  }
  const $pos = editor.state.doc.resolve(pos);
  const top = $pos.depth ? $pos.before(1) : pos;
  const node = editor.state.doc.nodeAt(top);
  if (!node) return null;
  const rect = el.getBoundingClientRect();
  const box = wrap.getBoundingClientRect();
  // Line up with the first line of text (headings have taller lines).
  const firstLine = node.isTextblock ? Math.min(rect.height, parseFloat(getComputedStyle(el).lineHeight) || 28) : 28;
  return { pos: top, top: rect.top - box.top + firstLine / 2 - 14, type: node.type.name, empty: node.type.name === "paragraph" && node.content.size === 0 };
}

/** Drags the whole block: ProseMirror moves it to wherever it is dropped. */
function startBlockDrag(view: EditorView, pos: number, e: React.DragEvent) {
  const selection = NodeSelection.create(view.state.doc, pos);
  view.dispatch(view.state.tr.setSelection(selection));
  const slice = selection.content();
  const { dom, text } = view.serializeForClipboard(slice);
  e.dataTransfer.clearData();
  e.dataTransfer.setData("text/html", dom.innerHTML);
  e.dataTransfer.setData("text/plain", text);
  e.dataTransfer.effectAllowed = "copyMove";
  const blockEl = view.nodeDOM(pos);
  if (blockEl instanceof HTMLElement) e.dataTransfer.setDragImage(blockEl, 0, 0);
  view.dragging = { slice, move: true };
}

function arrowKeys(e: React.KeyboardEvent<HTMLDivElement>) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled)"));
  const index = items.indexOf(document.activeElement as HTMLElement);
  const next = items[(index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
  if (next) {
    e.preventDefault();
    next.focus();
  }
}
