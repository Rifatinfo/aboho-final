"use client";

import type { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  CodeXmlIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  Heading4Icon,
  Heading5Icon,
  Heading6Icon,
  ListIcon,
  ListOrderedIcon,
  PilcrowIcon,
  QuoteIcon,
  TextQuoteIcon,
} from "lucide-react";
import type { ReactNode } from "react";

/** The kinds of text block an editor can turn the current block into. */
export type BlockKind = "paragraph" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "blockquote" | "pullQuote" | "codeBlock" | "bulletList" | "orderedList";

export const BLOCK_TYPES: { key: BlockKind; label: string; icon: ReactNode; shortcut?: string }[] = [
  { key: "paragraph", label: "Paragraph", icon: <PilcrowIcon />, shortcut: "Ctrl+Alt+0" },
  { key: "h1", label: "Heading 1", icon: <Heading1Icon />, shortcut: "Ctrl+Alt+1" },
  { key: "h2", label: "Heading 2", icon: <Heading2Icon />, shortcut: "Ctrl+Alt+2" },
  { key: "h3", label: "Heading 3", icon: <Heading3Icon />, shortcut: "Ctrl+Alt+3" },
  { key: "h4", label: "Heading 4", icon: <Heading4Icon />, shortcut: "Ctrl+Alt+4" },
  { key: "h5", label: "Heading 5", icon: <Heading5Icon />, shortcut: "Ctrl+Alt+5" },
  { key: "h6", label: "Heading 6", icon: <Heading6Icon />, shortcut: "Ctrl+Alt+6" },
  { key: "blockquote", label: "Quote", icon: <QuoteIcon />, shortcut: "Ctrl+Shift+B" },
  { key: "pullQuote", label: "Pull quote", icon: <TextQuoteIcon /> },
  { key: "codeBlock", label: "Code block", icon: <CodeXmlIcon />, shortcut: "Ctrl+Alt+C" },
  { key: "bulletList", label: "Bulleted list", icon: <ListIcon />, shortcut: "Ctrl+Shift+8" },
  { key: "orderedList", label: "Numbered list", icon: <ListOrderedIcon />, shortcut: "Ctrl+Shift+7" },
];

/** What kind of block the cursor is in (the innermost text block wins, then lists, then quotes). */
export function currentBlock(editor: Editor): BlockKind {
  for (const level of [1, 2, 3, 4, 5, 6] as const) if (editor.isActive("heading", { level })) return `h${level}`;
  if (editor.isActive("codeBlock")) return "codeBlock";
  if (editor.isActive("pullQuote")) return "pullQuote";
  if (editor.isActive("orderedList")) return "orderedList";
  if (editor.isActive("bulletList")) return "bulletList";
  if (editor.isActive("blockquote")) return "blockquote";
  return "paragraph";
}

/** Turns the current block (or selected blocks) into another kind. */
export function setBlock(editor: Editor, kind: BlockKind) {
  if (currentBlock(editor) === kind) return;
  const chain = editor.chain().focus();
  switch (kind) {
    case "paragraph":
      chain.clearNodes().run();
      return;
    case "blockquote":
      chain.clearNodes().setBlockquote().run();
      return;
    case "pullQuote":
      chain.clearNodes().setNode("pullQuote").run();
      return;
    case "codeBlock":
      chain.clearNodes().setCodeBlock().run();
      return;
    case "bulletList":
      chain.toggleBulletList().run();
      return;
    case "orderedList":
      chain.toggleOrderedList().run();
      return;
    default:
      chain
        .clearNodes()
        .setHeading({ level: Number(kind.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6 })
        .run();
  }
}

/** The position of the top-level block that contains the cursor. */
export function topBlockPos(editor: Editor): number | null {
  const { selection } = editor.state;
  const $from = selection.$from;
  if ($from.depth === 0) return selection.from < editor.state.doc.content.size ? selection.from : null;
  return $from.before(1);
}

/** Moves the top-level block at `pos` one place up or down. Returns its new position. */
export function moveBlock(editor: Editor, pos: number, dir: -1 | 1): number | null {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node) return null;
  const index = state.doc.resolve(pos).index(0);
  const neighbour = index + dir;
  if (neighbour < 0 || neighbour >= state.doc.childCount) return null;
  const other = state.doc.child(neighbour);
  const target = dir < 0 ? pos - other.nodeSize : pos + other.nodeSize;
  const tr = state.tr.delete(pos, pos + node.nodeSize).insert(target, node);
  tr.setSelection(selectionIn(tr.doc, target)).scrollIntoView();
  view.dispatch(tr);
  view.focus();
  return target;
}

export function duplicateBlock(editor: Editor, pos: number) {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node) return;
  const target = pos + node.nodeSize;
  const tr = state.tr.insert(target, node);
  tr.setSelection(selectionIn(tr.doc, target)).scrollIntoView();
  view.dispatch(tr);
  view.focus();
}

export function deleteBlock(editor: Editor, pos: number) {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node) return;
  const tr = state.doc.childCount === 1 ? state.tr.replaceWith(pos, pos + node.nodeSize, state.schema.nodes.paragraph.create()) : state.tr.delete(pos, pos + node.nodeSize);
  tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)))).scrollIntoView();
  view.dispatch(tr);
  view.focus();
}

/** A selection inside the block at `pos`: the text cursor for text, the whole node for atoms. */
function selectionIn(doc: PMNode, pos: number) {
  const node = doc.nodeAt(pos);
  if (node?.isAtom) return NodeSelection.create(doc, pos);
  return TextSelection.near(doc.resolve(pos + 1));
}
