"use client";

import type { Editor } from "@tiptap/react";
import { ExternalLinkIcon, Link2OffIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { normalizeHref } from "./doc";

/**
 * Insert or edit a link: text, URL (checked and completed with https://),
 * "open in a new tab", and remove. Shown as a small panel near the text.
 */
export function LinkEditor({ editor, position, onClose }: { editor: Editor; position: { top: number; left: number }; onClose: () => void }) {
  // Read once when the panel opens (an existing link is selected as a whole).
  const [initial] = useState(() => {
    const attrs = editor.getAttributes("link") as { href?: string; target?: string | null };
    if (attrs.href) editor.chain().extendMarkRange("link").run();
    const { from, to } = editor.state.selection;
    return { href: attrs.href ?? "", newTab: attrs.target === "_blank", text: editor.state.doc.textBetween(from, to, " "), editing: Boolean(attrs.href) };
  });
  const [text, setText] = useState(initial.text);
  const [href, setHref] = useState(initial.href);
  const [newTab, setNewTab] = useState(initial.editing ? initial.newTab : true);
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    urlRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [onClose]);

  const apply = (e: FormEvent) => {
    e.preventDefault();
    const url = normalizeHref(href);
    if (!url) {
      setError("Enter a full web address, e.g. https://example.com, a /site path, mailto: or tel:");
      return;
    }
    const attrs = { href: url, target: newTab && /^https?:/.test(url) ? "_blank" : null };
    const label = text.trim() || url;
    const chain = editor.chain().focus();
    if (label !== initial.text) {
      // New or changed link text: replace the selection with linked text.
      chain
        .insertContent({ type: "text", text: label, marks: [{ type: "link", attrs }] })
        .unsetMark("link")
        .run();
    } else {
      chain.extendMarkRange("link").setLink(attrs).run();
    }
    onClose();
  };

  const remove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  };

  return (
    <form
      ref={panelRef}
      onSubmit={apply}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
          editor.commands.focus();
        }
      }}
      className="absolute z-[60] w-[340px] max-w-[calc(100vw-2rem)] space-y-2.5 rounded-lg border border-line bg-surface p-3 shadow-xl"
      style={{ top: position.top, left: position.left }}
      aria-label={initial.editing ? "Edit link" : "Insert link"}
    >
      <label className="block text-[12px] font-medium text-ink-2">
        Text
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Link text" className="mt-1 h-8 w-full rounded-md border border-line px-2 font-bn text-[13.5px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-focus/25" />
      </label>
      <label className="block text-[12px] font-medium text-ink-2">
        URL
        <input
          ref={urlRef}
          value={href}
          onChange={(e) => {
            setHref(e.target.value);
            setError(null);
          }}
          placeholder="https://"
          inputMode="url"
          aria-invalid={Boolean(error)}
          className="mt-1 h-8 w-full rounded-md border border-line px-2 text-[13px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-focus/25 aria-[invalid=true]:border-danger"
        />
      </label>
      {error && <p className="text-[12px] text-danger">{error}</p>}
      <Checkbox checked={newTab} onChange={setNewTab} label={<span className="text-[13px]">Open in a new tab</span>} />
      <div className="flex items-center gap-2 pt-1">
        <Button type="submit" variant="primary" size="sm">
          {initial.editing ? "Update link" : "Insert link"}
        </Button>
        {initial.editing && (
          <>
            <a href={initial.href} target="_blank" rel="noopener noreferrer" title="Open link" className="flex h-8 w-8 items-center justify-center rounded-md text-ink-2 hover:bg-paper">
              <ExternalLinkIcon className="h-4 w-4" />
            </a>
            <button type="button" onClick={remove} title="Remove link" className="ml-auto flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-danger hover:bg-danger-soft">
              <Link2OffIcon className="h-4 w-4" /> Remove
            </button>
          </>
        )}
      </div>
    </form>
  );
}
