"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { CircleAlertIcon, CloudIcon, LoaderCircleIcon } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/utils/cn";
import { countWords, readingMinutes } from "./doc";

export type SaveStatus = "idle" | "saving" | "saved" | "unsaved" | "error";

const STATUS: Record<Exclude<SaveStatus, "idle">, { label: string; className: string }> = {
  saving: { label: "Saving…", className: "text-muted" },
  saved: { label: "Saved", className: "text-ok" },
  unsaved: { label: "Unsaved changes", className: "text-warn" },
  error: { label: "Couldn't save", className: "text-danger" },
};

/** Word and character counts, reading time and the save status. */
export function StatusBar({ editor, status, statusDetail, uploading = 0, className }: { editor: Editor; status: SaveStatus; statusDetail?: string; uploading?: number; className?: string }) {
  const counts = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const text = e.state.doc.textBetween(0, e.state.doc.content.size, " ", " ");
      const words = countWords(text);
      return { words, chars: e.storage.characterCount.characters(), minutes: readingMinutes(words) };
    },
  });
  const st = status === "idle" ? null : STATUS[status];

  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 text-[12px] text-muted", className)}>
      <span className="tnum">{counts.words.toLocaleString()} words</span>
      <span className="tnum">{counts.chars.toLocaleString()} characters</span>
      <span className="tnum">{counts.minutes ? `${counts.minutes} min read` : "—"}</span>
      <span className="ml-auto" />
      {uploading > 0 && (
        <span role="status" className="inline-flex items-center gap-1.5 font-medium text-brand">
          <LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" />
          Uploading {uploading} image{uploading > 1 ? "s" : ""}…
        </span>
      )}
      {st && (
        <span role="status" aria-live="polite" title={statusDetail} className={cn("inline-flex items-center gap-1.5 font-medium", st.className)}>
          {status === "saving" ? (
            <LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" />
          ) : status === "error" ? (
            <CircleAlertIcon className="h-3.5 w-3.5" />
          ) : status === "unsaved" ? (
            <span className="h-2 w-2 rounded-full bg-current" />
          ) : (
            <CloudIcon className="h-3.5 w-3.5" />
          )}
          {st.label}
        </span>
      )}
    </div>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Bold / italic / underline", "Ctrl+B / Ctrl+I / Ctrl+U"],
  ["Strikethrough", "Ctrl+Shift+S"],
  ["Inline code", "Ctrl+E"],
  ["Highlight", "Ctrl+Shift+H"],
  ["Superscript / subscript", "Ctrl+. / Ctrl+,"],
  ["Insert or edit link", "Ctrl+K"],
  ["Paragraph", "Ctrl+Alt+0"],
  ["Heading 1–6", "Ctrl+Alt+1 … 6"],
  ["Quote", "Ctrl+Shift+B"],
  ["Code block", "Ctrl+Alt+C"],
  ["Bulleted / numbered list", "Ctrl+Shift+8 / 7"],
  ["Indent / outdent", "Tab / Shift+Tab"],
  ["Align left / centre / right / justify", "Ctrl+Shift+L / E / R / J"],
  ["Move block up / down", "Alt+Shift+↑ / ↓"],
  ["Line break in the same paragraph", "Shift+Enter"],
  ["Undo / redo", "Ctrl+Z / Ctrl+Shift+Z"],
  ["Find and replace", "Ctrl+F"],
  ["Leave the editor", "Esc"],
  ["Save", "Ctrl+S"],
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const keys = (value: string) => (mac ? value.replace(/Ctrl/g, "⌘").replace(/Alt/g, "⌥") : value);
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" description="Markdown also works while typing: # for headings, > for quotes, - or 1. for lists, --- for a divider." size="md">
      <dl className="divide-y divide-line-soft">
        {SHORTCUTS.map(([label, combo]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-2 text-[13px]">
            <dt className="text-ink-2">{label}</dt>
            <dd>
              <kbd className="rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[11.5px] text-ink">{keys(combo)}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
