"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { CaseSensitiveIcon, ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { ToolbarButton } from "./ui";

const input = "h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2.5 font-bn text-[14px] text-ink placeholder:text-faint focus:border-brand focus:outline-none";
const action = "h-8 shrink-0 rounded-md border border-line px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-paper disabled:pointer-events-none disabled:opacity-40";

/** Find & replace across the article. Enter / Shift+Enter step through matches; Esc closes. */
export function FindReplaceBar({ editor, focusKey, onClose }: { editor: Editor; focusKey: number; onClose: () => void }) {
  const [term, setTerm] = useState(() => editor.storage.findReplace.term || editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, " ").slice(0, 100));
  const [replacement, setReplacement] = useState("");
  const findRef = useRef<HTMLInputElement>(null);

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      count: e.storage.findReplace.results.length,
      index: e.storage.findReplace.index,
      caseSensitive: e.storage.findReplace.caseSensitive,
    }),
  });

  useEffect(() => {
    editor.commands.setSearchTerm(term);
  }, [editor, term]);

  // Clear highlights when the bar closes.
  useEffect(() => () => void (!editor.isDestroyed && editor.commands.setSearchTerm("")), [editor]);

  // Ctrl+F again while open re-focuses the search box.
  useEffect(() => {
    findRef.current?.focus();
    findRef.current?.select();
  }, [focusKey]);

  const close = () => {
    onClose();
    editor.commands.focus();
  };

  return (
    <div
      role="search"
      aria-label="Find and replace"
      className="flex flex-wrap items-center gap-2 border-b border-line bg-paper/60 px-3 py-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
      }}
    >
      <div className="flex min-w-[220px] flex-1 items-center gap-1.5">
        <input
          ref={findRef}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (e.shiftKey) editor.commands.findPrevious();
              else editor.commands.findNext();
            }
          }}
          placeholder="Find"
          aria-label="Find"
          className={input}
        />
        <span className="tnum w-16 shrink-0 text-center text-[12px] text-muted" aria-live="polite">
          {term ? (s.count ? `${s.index + 1} of ${s.count}` : "No results") : ""}
        </span>
        <ToolbarButton label="Match case" active={s.caseSensitive} onClick={() => editor.commands.setCaseSensitive(!s.caseSensitive)}>
          <CaseSensitiveIcon />
        </ToolbarButton>
        <ToolbarButton label="Previous match" shortcut="Shift+Enter" disabled={!s.count} onClick={() => editor.commands.findPrevious()}>
          <ChevronUpIcon />
        </ToolbarButton>
        <ToolbarButton label="Next match" shortcut="Enter" disabled={!s.count} onClick={() => editor.commands.findNext()}>
          <ChevronDownIcon />
        </ToolbarButton>
      </div>
      <div className="flex min-w-[220px] flex-1 items-center gap-1.5">
        <input
          value={replacement}
          onChange={(e) => setReplacement(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              editor.commands.replaceCurrent(replacement);
            }
          }}
          placeholder="Replace with"
          aria-label="Replace with"
          className={input}
        />
        <button type="button" disabled={!s.count} onClick={() => editor.commands.replaceCurrent(replacement)} className={action}>
          Replace
        </button>
        <button type="button" disabled={!s.count} onClick={() => editor.commands.replaceAll(replacement)} className={cn(action, "bg-surface")}>
          Replace all
        </button>
        <ToolbarButton label="Close find and replace" shortcut="Esc" onClick={close}>
          <XIcon />
        </ToolbarButton>
      </div>
    </div>
  );
}
