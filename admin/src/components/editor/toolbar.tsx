"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BaselineIcon,
  BoldIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  CodeIcon,
  CodeXmlIcon,
  EllipsisIcon,
  HighlighterIcon,
  ImagePlusIcon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  ItalicIcon,
  KeyboardIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  PlusIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  SearchIcon,
  Share2Icon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TableIcon,
  TextQuoteIcon,
  UnderlineIcon,
  Undo2Icon,
  VideoIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { ANIMATED_ITEMS, type InsertKind } from "./block-handle";
import { BLOCK_TYPES, currentBlock, setBlock } from "./blocks";
import { FONT_FAMILIES, FONT_SIZES, HIGHLIGHTS, TEXT_COLORS } from "./doc";
import { Dropdown, MenuDivider, MenuItem, MenuLabel, Swatches, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "./ui";

export interface ToolbarActions {
  onLink: () => void;
  onImage: () => void;
  onVideo: () => void;
  onEmbed: () => void;
  onInsert: (kind: InsertKind) => void;
  onFind: () => void;
  onShortcuts: () => void;
  fullscreen: boolean;
  onFullscreen: () => void;
  expanded: boolean;
  onExpand: () => void;
}

const ALIGNMENTS = [
  { key: "left", label: "Align left", icon: <AlignLeftIcon />, shortcut: "Ctrl+Shift+L" },
  { key: "center", label: "Align centre", icon: <AlignCenterIcon />, shortcut: "Ctrl+Shift+E" },
  { key: "right", label: "Align right", icon: <AlignRightIcon />, shortcut: "Ctrl+Shift+R" },
  { key: "justify", label: "Justify", icon: <AlignJustifyIcon />, shortcut: "Ctrl+Shift+J" },
] as const;

/** The editor's main toolbar, in groups: history, styles, formatting, alignment, lists, insert, more, view. */
export function Toolbar({ editor, actions, className }: { editor: Editor; actions: ToolbarActions; className?: string }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const style = e.getAttributes("textStyle") as { color?: string; fontSize?: string; fontFamily?: string };
      return {
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
        block: currentBlock(e),
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        underline: e.isActive("underline"),
        strike: e.isActive("strike"),
        code: e.isActive("code"),
        superscript: e.isActive("superscript"),
        subscript: e.isActive("subscript"),
        link: e.isActive("link"),
        color: style.color ?? null,
        highlight: (e.getAttributes("highlight") as { color?: string }).color ?? (e.isActive("highlight") ? "#fff1a8" : null),
        fontSize: style.fontSize ?? null,
        fontFamily: style.fontFamily ?? null,
        align: (["center", "right", "justify"] as const).find((a) => e.isActive({ textAlign: a })) ?? "left",
        inCode: e.isActive("codeBlock"),
        inTable: e.isActive("table"),
        canIndent: e.can().indent(),
        canOutdent: e.can().outdent(),
      };
    },
  });

  const run = () => editor.chain().focus();
  const marksOff = s.inCode;
  const block = BLOCK_TYPES.find((b) => b.key === s.block) ?? BLOCK_TYPES[0];
  const align = ALIGNMENTS.find((a) => a.key === s.align) ?? ALIGNMENTS[0];
  const family = FONT_FAMILIES.find((f) => f.value === s.fontFamily) ?? FONT_FAMILIES[0];

  return (
    <div role="toolbar" aria-label="Formatting" aria-orientation="horizontal" className={cn("flex flex-wrap items-center gap-y-1 px-2 py-1.5", className)}>
      <ToolbarGroup label="History">
        <ToolbarButton label="Undo" shortcut="Ctrl+Z" disabled={!s.canUndo} onClick={() => run().undo().run()}>
          <Undo2Icon />
        </ToolbarButton>
        <ToolbarButton label="Redo" shortcut="Ctrl+Shift+Z" disabled={!s.canRedo} onClick={() => run().redo().run()}>
          <Redo2Icon />
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />

      <ToolbarGroup label="Text styles">
        <Dropdown label="Text style" width="w-60" triggerClassName="w-[132px] justify-between" trigger={<span className="truncate text-[13px] font-medium">{block.label}</span>}>
          {(close) =>
            BLOCK_TYPES.map((b) => (
              <MenuItem
                key={b.key}
                icon={b.icon}
                hint={b.shortcut}
                active={s.block === b.key}
                label={<BlockPreview kind={b.key}>{b.label}</BlockPreview>}
                onSelect={() => {
                  setBlock(editor, b.key);
                  close();
                }}
              />
            ))
          }
        </Dropdown>
        <Dropdown label="Font" width="w-48" disabled={marksOff} triggerClassName="hidden w-[92px] justify-between sm:flex" trigger={<span className="truncate text-[13px]">{family.label}</span>}>
          {(close) =>
            FONT_FAMILIES.map((f) => (
              <MenuItem
                key={f.label}
                active={s.fontFamily === f.value}
                label={<span style={{ fontFamily: f.value ?? undefined }}>{f.label}</span>}
                onSelect={() => {
                  if (f.value) run().setFontFamily(f.value).run();
                  else run().unsetFontFamily().run();
                  close();
                }}
              />
            ))
          }
        </Dropdown>
        <Dropdown label="Font size" width="w-32" disabled={marksOff} triggerClassName="w-[64px] justify-between" trigger={<span className="tnum text-[13px]">{s.fontSize ? s.fontSize.replace("px", "") : "Size"}</span>}>
          {(close) => (
            <>
              <MenuItem
                label="Default"
                active={!s.fontSize}
                onSelect={() => {
                  run().unsetFontSize().run();
                  close();
                }}
              />
              {FONT_SIZES.map((size) => (
                <MenuItem
                  key={size}
                  label={<span className="tnum">{size.replace("px", "")}</span>}
                  active={s.fontSize === size}
                  onSelect={() => {
                    run().setFontSize(size).run();
                    close();
                  }}
                />
              ))}
            </>
          )}
        </Dropdown>
      </ToolbarGroup>
      <ToolbarSeparator />

      <ToolbarGroup label="Text formatting">
        <ToolbarButton label="Bold" shortcut="Ctrl+B" active={s.bold} disabled={marksOff} onClick={() => run().toggleBold().run()}>
          <BoldIcon />
        </ToolbarButton>
        <ToolbarButton label="Italic" shortcut="Ctrl+I" active={s.italic} disabled={marksOff} onClick={() => run().toggleItalic().run()}>
          <ItalicIcon />
        </ToolbarButton>
        <ToolbarButton label="Underline" shortcut="Ctrl+U" active={s.underline} disabled={marksOff} onClick={() => run().toggleUnderline().run()}>
          <UnderlineIcon />
        </ToolbarButton>
        <ToolbarButton label="Strikethrough" shortcut="Ctrl+Shift+S" active={s.strike} disabled={marksOff} onClick={() => run().toggleStrike().run()}>
          <StrikethroughIcon />
        </ToolbarButton>
        <ToolbarButton label="Inline code" shortcut="Ctrl+E" active={s.code} disabled={marksOff} onClick={() => run().toggleCode().run()}>
          <CodeIcon />
        </ToolbarButton>
        <Dropdown label="Text colour" width="w-48" caret={false} disabled={marksOff} active={Boolean(s.color)} trigger={<ColorGlyph icon={<BaselineIcon />} color={s.color} />}>
          {(close) => (
            <>
              <MenuLabel>Text colour</MenuLabel>
              <Swatches
                colors={TEXT_COLORS}
                value={s.color}
                noneLabel="Default colour"
                onPick={(color) => {
                  if (color) run().setColor(color).run();
                  else run().unsetColor().run();
                  close();
                }}
              />
            </>
          )}
        </Dropdown>
        <Dropdown label="Highlight" width="w-48" caret={false} disabled={marksOff} active={Boolean(s.highlight)} trigger={<ColorGlyph icon={<HighlighterIcon />} color={s.highlight} />}>
          {(close) => (
            <>
              <MenuLabel>Highlight</MenuLabel>
              <Swatches
                colors={HIGHLIGHTS}
                value={s.highlight}
                noneLabel="No highlight"
                onPick={(color) => {
                  if (color) run().setHighlight({ color }).run();
                  else run().unsetHighlight().run();
                  close();
                }}
              />
            </>
          )}
        </Dropdown>
        <Dropdown label="More formatting" width="w-56" caret={false} active={s.superscript || s.subscript} trigger={<EllipsisIcon />}>
          {(close) => (
            <>
              <MenuItem
                icon={<SuperscriptIcon />}
                label="Superscript"
                hint="Ctrl+."
                active={s.superscript}
                disabled={marksOff}
                onSelect={() => {
                  run().toggleSuperscript().run();
                  close();
                }}
              />
              <MenuItem
                icon={<SubscriptIcon />}
                label="Subscript"
                hint="Ctrl+,"
                active={s.subscript}
                disabled={marksOff}
                onSelect={() => {
                  run().toggleSubscript().run();
                  close();
                }}
              />
              <MenuDivider />
              <MenuItem
                icon={<RemoveFormattingIcon />}
                label="Clear formatting"
                onSelect={() => {
                  run().unsetAllMarks().unsetTextAlign().run();
                  close();
                }}
              />
            </>
          )}
        </Dropdown>
      </ToolbarGroup>
      <ToolbarSeparator />

      <ToolbarGroup label="Alignment">
        <Dropdown label={`Alignment: ${align.label}`} width="w-52" trigger={align.icon} active={s.align !== "left"} disabled={s.inCode}>
          {(close) =>
            ALIGNMENTS.map((a) => (
              <MenuItem
                key={a.key}
                icon={a.icon}
                label={a.label}
                hint={a.shortcut}
                active={s.align === a.key}
                onSelect={() => {
                  if (a.key === "left") run().unsetTextAlign().run();
                  else run().setTextAlign(a.key).run();
                  close();
                }}
              />
            ))
          }
        </Dropdown>
      </ToolbarGroup>
      <ToolbarSeparator />

      <ToolbarGroup label="Lists">
        <ToolbarButton label="Bulleted list" shortcut="Ctrl+Shift+8" active={s.block === "bulletList"} onClick={() => run().toggleBulletList().run()}>
          <ListIcon />
        </ToolbarButton>
        <ToolbarButton label="Numbered list" shortcut="Ctrl+Shift+7" active={s.block === "orderedList"} onClick={() => run().toggleOrderedList().run()}>
          <ListOrderedIcon />
        </ToolbarButton>
        <ToolbarButton label="Decrease indent" shortcut="Shift+Tab" disabled={!s.canOutdent} onClick={() => run().outdent().run()}>
          <IndentDecreaseIcon />
        </ToolbarButton>
        <ToolbarButton label="Increase indent" shortcut="Tab" disabled={!s.canIndent} onClick={() => run().indent().run()}>
          <IndentIncreaseIcon />
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />

      <ToolbarGroup label="Insert">
        <ToolbarButton label={s.link ? "Edit link" : "Insert link"} shortcut="Ctrl+K" active={s.link} disabled={marksOff} onClick={actions.onLink}>
          <LinkIcon />
        </ToolbarButton>
        <ToolbarButton label="Insert image" onClick={actions.onImage}>
          <ImagePlusIcon />
        </ToolbarButton>
        <ToolbarButton label="Insert video" onClick={actions.onVideo}>
          <VideoIcon />
        </ToolbarButton>
        <Dropdown label="Insert table" width="w-auto" caret={false} disabled={s.inTable} trigger={<TableIcon />}>
          {(close) => (
            <TablePicker
              onPick={(rows, cols) => {
                run().insertTable({ rows, cols, withHeaderRow: true }).run();
                close();
              }}
            />
          )}
        </Dropdown>
        <Dropdown label="Insert block" width="w-64" trigger={<PlusIcon />}>
          {(close) => (
            <>
              <MenuLabel>Animated</MenuLabel>
              {ANIMATED_ITEMS.map((item) => (
                <MenuItem
                  key={item.key}
                  icon={item.icon}
                  label={item.label}
                  hint={item.hint}
                  onSelect={() => {
                    close();
                    actions.onInsert(item.key);
                  }}
                />
              ))}
              <MenuDivider />
              <MenuItem
                icon={<Share2Icon />}
                label="Social post / embed"
                onSelect={() => {
                  close();
                  actions.onEmbed();
                }}
              />
              <MenuItem
                icon={<QuoteIcon />}
                label="Quote"
                onSelect={() => {
                  setBlock(editor, "blockquote");
                  close();
                }}
              />
              <MenuItem
                icon={<TextQuoteIcon />}
                label="Pull quote"
                onSelect={() => {
                  setBlock(editor, "pullQuote");
                  close();
                }}
              />
              <MenuItem
                icon={<CodeXmlIcon />}
                label="Code block"
                onSelect={() => {
                  setBlock(editor, "codeBlock");
                  close();
                }}
              />
              <MenuItem
                icon={<MinusIcon />}
                label="Divider"
                onSelect={() => {
                  run().setHorizontalRule().run();
                  close();
                }}
              />
            </>
          )}
        </Dropdown>
      </ToolbarGroup>
      <ToolbarSeparator />

      <ToolbarGroup label="Advanced">
        <ToolbarButton label="Find and replace" shortcut="Ctrl+F" onClick={actions.onFind}>
          <SearchIcon />
        </ToolbarButton>
        <ToolbarButton label="Keyboard shortcuts" onClick={actions.onShortcuts}>
          <KeyboardIcon />
        </ToolbarButton>
      </ToolbarGroup>

      <div className="ml-auto flex items-center gap-0.5 pl-1" role="group" aria-label="View">
        {!actions.fullscreen && (
          <ToolbarButton label={actions.expanded ? "Collapse editor" : "Expand editor"} onClick={actions.onExpand}>
            {actions.expanded ? <ChevronsDownUpIcon /> : <ChevronsUpDownIcon />}
          </ToolbarButton>
        )}
        <ToolbarButton label={actions.fullscreen ? "Exit full screen" : "Full screen"} shortcut={actions.fullscreen ? "Esc" : undefined} active={actions.fullscreen} onClick={actions.onFullscreen}>
          {actions.fullscreen ? <Minimize2Icon /> : <Maximize2Icon />}
        </ToolbarButton>
      </div>
    </div>
  );
}

function BlockPreview({ kind, children }: { kind: string; children: ReactNode }) {
  const cls: Record<string, string> = {
    h1: "text-[17px] font-bold",
    h2: "text-[15.5px] font-bold",
    h3: "text-[14.5px] font-semibold",
    h4: "text-[13.5px] font-semibold",
    h5: "text-[13px] font-semibold",
    h6: "text-[12px] font-semibold uppercase tracking-wide",
    codeBlock: "font-mono text-[12.5px]",
    pullQuote: "italic",
  };
  return <span className={cls[kind]}>{children}</span>;
}

/** An icon with a coloured bar under it showing the current colour. */
function ColorGlyph({ icon, color }: { icon: ReactNode; color: string | null }) {
  return (
    <span className="relative flex flex-col items-center">
      {icon}
      <span className="mt-[1px] h-[3px] w-4 rounded-full" style={{ backgroundColor: color ?? "transparent", boxShadow: color ? undefined : "inset 0 0 0 1px var(--color-line)" }} />
    </span>
  );
}

/** Pick a table size by hovering a grid (or the arrow keys); click to insert. */
export function TablePicker({ onPick }: { onPick: (rows: number, cols: number) => void }) {
  const MAX = 8;
  const [size, setSize] = useState({ rows: 3, cols: 3 });
  return (
    <div className="p-2">
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${MAX}, 1rem)` }}
        onKeyDown={(e) => {
          const step = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
          if (step) {
            e.preventDefault();
            e.stopPropagation();
            setSize((v) => ({ rows: Math.min(MAX, Math.max(1, v.rows + step[0])), cols: Math.min(MAX, Math.max(1, v.cols + step[1])) }));
          } else if (e.key === "Enter") {
            e.preventDefault();
            onPick(size.rows, size.cols);
          }
        }}
      >
        {Array.from({ length: MAX * MAX }, (_, i) => {
          const row = Math.floor(i / MAX) + 1;
          const col = (i % MAX) + 1;
          const on = row <= size.rows && col <= size.cols;
          return (
            <button
              key={i}
              type="button"
              tabIndex={i === 0 ? 0 : -1}
              aria-label={`${row} × ${col} table`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setSize({ rows: row, cols: col })}
              onClick={() => onPick(row, col)}
              className={cn("h-4 w-4 rounded-[3px] border transition-colors", on ? "border-brand bg-brand-soft" : "border-line bg-surface")}
            />
          );
        })}
      </div>
      <p className="tnum mt-2 text-center text-[12px] text-muted" aria-live="polite">
        {size.rows} × {size.cols} table
      </p>
    </div>
  );
}
