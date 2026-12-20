"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect } from "react";
import type { RichDoc } from "@/types/cms";
import { cn } from "@/utils/cn";
import { buildExtensions } from "./extensions";

/** A rich-text body shown exactly as the editor renders it, without editing. */
export function ReadOnlyDoc({ value, className }: { value: RichDoc; className?: string }) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions: buildExtensions({ placeholder: "" }),
    content: value,
    editorProps: { attributes: { class: "rte-content", lang: "bn" } },
  });
  useEffect(() => {
    if (editor && !editor.isDestroyed) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);
  if (!editor) return <div className="h-60 animate-pulse rounded-lg bg-paper" aria-hidden="true" />;
  return (
    <div className={cn("rte", className)}>
      <EditorContent editor={editor} />
    </div>
  );
}
