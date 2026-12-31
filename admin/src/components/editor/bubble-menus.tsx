"use client";

import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  BetweenHorizontalEndIcon,
  BetweenHorizontalStartIcon,
  BetweenVerticalEndIcon,
  BetweenVerticalStartIcon,
  BoldIcon,
  CodeIcon,
  ExternalLinkIcon,
  HighlighterIcon,
  ItalicIcon,
  LinkIcon,
  PanelTopIcon,
  PencilIcon,
  RemoveFormattingIcon,
  SparklesIcon,
  StrikethroughIcon,
  TableCellsMergeIcon,
  TableCellsSplitIcon,
  Trash2Icon,
  UnderlineIcon,
  UnlinkIcon,
} from "lucide-react";
import { Dropdown, MenuDivider, MenuItem, ToolbarButton, ToolbarSeparator } from "./ui";

// Flip below the selection when the sticky toolbar (topbar + editor toolbar) would cover the menu.
const STICKY_FLIP = { padding: { top: 150 } };
// …and hide it while the selected text itself is scrolled under that toolbar.
const STICKY_HIDE = { padding: { top: 130 } };

const bar = "flex items-center gap-0.5 rounded-lg border border-line bg-surface p-1 shadow-lg";

/**
 * Appears over selected text with the most used formatting, and over a link
 * (cursor inside it) with its address and edit / remove / open.
 */
export function TextBubbleMenu({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      empty: e.state.selection.empty,
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      highlight: e.isActive("highlight"),
      link: e.isActive("link"),
      href: (e.getAttributes("link") as { href?: string }).href ?? "",
    }),
  });
  const run = () => editor.chain().focus();

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="rteTextBubble"
      updateDelay={120}
      className="z-40"
      options={{ placement: "top", offset: 8, flip: STICKY_FLIP, shift: { padding: 8 }, hide: STICKY_HIDE }}
      shouldShow={({ editor: e, state, from, to }) => {
        const sel = state.selection;
        if (!e.isEditable || !e.isFocused || sel instanceof NodeSelection || sel instanceof CellSelection) return false;
        if (from === to) return e.isActive("link");
        if (e.isActive("codeBlock")) return false;
        return state.doc.textBetween(from, to, " ").trim().length > 0;
      }}
    >
      {s.empty && s.link ? (
        <div className={bar} role="toolbar" aria-label="Link">
          <a
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="max-w-[240px] truncate px-2 text-[12.5px] text-brand underline underline-offset-2"
            onMouseDown={(e) => e.preventDefault()}
          >
            {s.href}
          </a>
          <ToolbarSeparator />
          <ToolbarButton label="Edit link" shortcut="Ctrl+K" onClick={onLink}>
            <PencilIcon />
          </ToolbarButton>
          <ToolbarButton label="Open link in a new tab" onClick={() => window.open(s.href, "_blank", "noopener,noreferrer")}>
            <ExternalLinkIcon />
          </ToolbarButton>
          <ToolbarButton label="Remove link" danger onClick={() => run().extendMarkRange("link").unsetLink().run()}>
            <UnlinkIcon />
          </ToolbarButton>
        </div>
      ) : (
        <div className={bar} role="toolbar" aria-label="Selected text">
          <ToolbarButton label="Bold" shortcut="Ctrl+B" active={s.bold} onClick={() => run().toggleBold().run()}>
            <BoldIcon />
          </ToolbarButton>
          <ToolbarButton label="Italic" shortcut="Ctrl+I" active={s.italic} onClick={() => run().toggleItalic().run()}>
            <ItalicIcon />
          </ToolbarButton>
          <ToolbarButton label="Underline" shortcut="Ctrl+U" active={s.underline} onClick={() => run().toggleUnderline().run()}>
            <UnderlineIcon />
          </ToolbarButton>
          <ToolbarButton label="Strikethrough" shortcut="Ctrl+Shift+S" active={s.strike} onClick={() => run().toggleStrike().run()}>
            <StrikethroughIcon />
          </ToolbarButton>
          <ToolbarButton label="Inline code" shortcut="Ctrl+E" active={s.code} onClick={() => run().toggleCode().run()}>
            <CodeIcon />
          </ToolbarButton>
          <ToolbarButton label="Highlight" shortcut="Ctrl+Shift+H" active={s.highlight} onClick={() => run().toggleHighlight().run()}>
            <HighlighterIcon />
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton label={s.link ? "Edit link" : "Add link"} shortcut="Ctrl+K" active={s.link} onClick={onLink}>
            <LinkIcon />
          </ToolbarButton>
          <ToolbarButton label="Clear formatting" onClick={() => run().unsetAllMarks().run()}>
            <RemoveFormattingIcon />
          </ToolbarButton>
        </div>
      )}
    </BubbleMenu>
  );
}

/** Row, column, merge and header controls, shown above the table the cursor is in. */
export function TableBubbleMenu({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      canMerge: e.can().mergeCells(),
      canSplit: e.can().splitCell(),
      animated: e.getAttributes("table").animated === true,
    }),
  });
  const run = () => editor.chain().focus();

  // Anchor the menu to the table itself rather than the cursor, so it never covers the cell being edited.
  const tableElement = () => {
    const { $from } = editor.state.selection;
    for (let depth = $from.depth; depth > 0; depth--) {
      if ($from.node(depth).type.name === "table") {
        const dom = editor.view.nodeDOM($from.before(depth));
        return dom instanceof HTMLElement ? dom : null;
      }
    }
    return null;
  };

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="rteTableBubble"
      updateDelay={80}
      className="z-40"
      options={{ placement: "top-start", offset: 6, flip: STICKY_FLIP, shift: { padding: 8 }, hide: STICKY_HIDE }}
      getReferencedVirtualElement={() => {
        const el = tableElement();
        return el ? { getBoundingClientRect: () => el.getBoundingClientRect(), getClientRects: () => el.getClientRects() } : null;
      }}
      shouldShow={({ editor: e }) => e.isEditable && e.isFocused && e.isActive("table")}
    >
      <div className={bar} role="toolbar" aria-label="Table">
        <Dropdown label="Rows" width="w-52" trigger={<span className="text-[12.5px] font-medium">Row</span>}>
          {(close) => (
            <>
              <MenuItem icon={<BetweenHorizontalStartIcon />} label="Insert row above" onSelect={() => (run().addRowBefore().run(), close())} />
              <MenuItem icon={<BetweenHorizontalEndIcon />} label="Insert row below" onSelect={() => (run().addRowAfter().run(), close())} />
              <MenuItem icon={<PanelTopIcon />} label="Toggle header row" onSelect={() => (run().toggleHeaderRow().run(), close())} />
              <MenuDivider />
              <MenuItem icon={<Trash2Icon />} label="Delete row" danger onSelect={() => (run().deleteRow().run(), close())} />
            </>
          )}
        </Dropdown>
        <Dropdown label="Columns" width="w-56" trigger={<span className="text-[12.5px] font-medium">Column</span>}>
          {(close) => (
            <>
              <MenuItem icon={<BetweenVerticalStartIcon />} label="Insert column before" onSelect={() => (run().addColumnBefore().run(), close())} />
              <MenuItem icon={<BetweenVerticalEndIcon />} label="Insert column after" onSelect={() => (run().addColumnAfter().run(), close())} />
              <MenuItem icon={<PanelTopIcon className="-rotate-90" />} label="Toggle header column" onSelect={() => (run().toggleHeaderColumn().run(), close())} />
              <MenuDivider />
              <MenuItem icon={<Trash2Icon />} label="Delete column" danger onSelect={() => (run().deleteColumn().run(), close())} />
            </>
          )}
        </Dropdown>
        <ToolbarSeparator />
        <ToolbarButton label="Animate on the site" active={s.animated} onClick={() => run().updateAttributes("table", { animated: !s.animated }).run()}>
          <SparklesIcon />
        </ToolbarButton>
        <ToolbarButton label="Merge cells (select cells first)" disabled={!s.canMerge} onClick={() => run().mergeCells().run()}>
          <TableCellsMergeIcon />
        </ToolbarButton>
        <ToolbarButton label="Split cell" disabled={!s.canSplit} onClick={() => run().splitCell().run()}>
          <TableCellsSplitIcon />
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton label="Delete table" danger onClick={() => run().deleteTable().run()}>
          <Trash2Icon />
        </ToolbarButton>
      </div>
    </BubbleMenu>
  );
}
