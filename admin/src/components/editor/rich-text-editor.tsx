"use client";

import type { Editor } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import { EditorContent, useEditor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api-client";
import type { RichDoc } from "@/types/cms";
import { cn } from "@/utils/cn";
import { setBlock } from "./blocks";
import { BlockHandle, type InsertKind } from "./block-handle";
import { TableBubbleMenu, TextBubbleMenu } from "./bubble-menus";
import { EmbedDialog, type EmbedDialogState } from "./embed-dialog";
import { EDIT_VISUAL_EVENT } from "./extensions/data-block";
import { EDIT_EMBED_EVENT } from "./extensions/embed";
import { REPLACE_IMAGE_EVENT } from "./extensions/figure-image";
import { buildExtensions, OPEN_FIND_EVENT, OPEN_LINK_EVENT } from "./extensions";
import { FindReplaceBar } from "./find-replace-bar";
import { ImageDialog, type ImageChoice } from "./image-dialog";
import { LinkEditor } from "./link-editor";
import { cleanPastedHtml } from "./paste";
import { ShortcutsDialog, StatusBar, type SaveStatus } from "./status-bar";
import { Toolbar } from "./toolbar";
import { imageFiles, uploadImages } from "./upload";
import { blankVisual, type Visual } from "./visual";
import { VisualDialog, type VisualDialogState } from "./visual-dialog";

export interface RichTextEditorProps {
  /** Initial content. The editor is uncontrolled: change `key` to load a different document. */
  value: RichDoc;
  onChange: (doc: RichDoc) => void;
  /**
   * The document as the editor holds it, before anyone has edited it (the
   * editor adds default attributes and fixes shapes such as an empty body).
   * Not an edit: the form uses it as the saved state.
   */
  onNormalize?: (doc: RichDoc) => void;
  placeholder?: string;
  invalid?: boolean;
  /** Accessible name of the writing area. */
  label: string;
  status?: SaveStatus;
  statusDetail?: string;
}

/**
 * The article editor: TipTap with a grouped toolbar, bubble menus, a block
 * gutter, find & replace, media dialogs, full screen and a status bar.
 */
export function RichTextEditor({ value, onChange, onNormalize, placeholder = "লেখা শুরু করুন…", invalid, label, status = "idle", statusDetail }: RichTextEditorProps) {
  const toast = useToast();
  const shell = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const onNormalizeRef = useRef(onNormalize);
  // Becomes true with the first keystroke, click, paste or drop inside the editor.
  const touched = useRef(false);
  const touch = () => {
    touched.current = true;
  };
  const frame = useRef(0);

  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [link, setLink] = useState<{ top: number; left: number } | null>(null);
  const [find, setFind] = useState<number | null>(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [imageDialog, setImageDialog] = useState<{ replacePos?: number } | null>(null);
  const [embedDialog, setEmbedDialog] = useState<EmbedDialogState | null>(null);
  const [visualDialog, setVisualDialog] = useState<VisualDialogState | null>(null);
  const [uploading, setUploading] = useState(0);

  useEffect(() => {
    onChangeRef.current = onChange;
    onNormalizeRef.current = onNormalize;
  }, [onChange, onNormalize]);

  // Images dropped or pasted from the computer go to the media library first.
  const uploadAndInsert = useCallback(
    async (editor: Editor, files: File[], at?: number) => {
      setUploading((n) => n + files.length);
      try {
        const items = await uploadImages(files);
        const nodes = items.map((item) => ({ type: "image", attrs: { mediaId: item.id, src: item.url, alt: item.alt ?? "", caption: item.caption ?? "", credit: "", description: "", align: "center", width: 100 } }));
        const chain = editor.chain().focus();
        (at !== undefined ? chain.insertContentAt(Math.min(at, editor.state.doc.content.size), nodes) : chain.insertContent(nodes)).run();
        toast.success(items.length > 1 ? `${items.length} images uploaded` : "Image uploaded", "Add a caption and alt text below the image.");
      } catch (err) {
        toast.error("Couldn't upload the image", getErrorMessage(err));
      } finally {
        setUploading((n) => Math.max(0, n - files.length));
      }
    },
    [toast],
  );
  const uploadRef = useRef(uploadAndInsert);
  useEffect(() => {
    uploadRef.current = uploadAndInsert;
  }, [uploadAndInsert]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: buildExtensions({ placeholder }),
    content: value,
    editorProps: {
      attributes: {
        class: "rte-content",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        spellcheck: "true",
        lang: "bn",
      },
      // Keep the cursor clear of the sticky top bar + toolbar when the editor scrolls to it.
      scrollMargin: { top: 150, bottom: 60, left: 8, right: 8 },
      scrollThreshold: { top: 150, bottom: 60, left: 8, right: 8 },
      transformPastedHTML: cleanPastedHtml,
      handleDrop: (view: EditorView, event: DragEvent, _slice, moved: boolean) => {
        const files = imageFiles(event.dataTransfer?.files);
        if (moved || !files.length || !editorRef.current) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        void uploadRef.current(editorRef.current, files, at?.pos);
        return true;
      },
      handlePaste: (_view, event) => {
        const files = imageFiles(event.clipboardData?.files);
        // Let HTML pastes (Word, Google Docs, web pages) go through the cleaner.
        if (!files.length || !editorRef.current || event.clipboardData?.getData("text/html")) return false;
        event.preventDefault();
        void uploadRef.current(editorRef.current, files);
        return true;
      },
    },
    onCreate: ({ editor: e }) => {
      requestAnimationFrame(() => {
        if (!touched.current && !e.isDestroyed) onNormalizeRef.current?.(e.getJSON() as RichDoc);
      });
    },
    onUpdate: ({ editor: e }) => {
      // Changes nobody made (the editor tidying the loaded document) aren't edits.
      if (!touched.current) {
        onNormalizeRef.current?.(e.getJSON() as RichDoc);
        return;
      }
      // At most once per frame: typing stays smooth on long articles.
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => onChangeRef.current(e.getJSON() as RichDoc));
    },
  });
  const editorRef = useRef<Editor | null>(null);
  useEffect(() => {
    editorRef.current = editor;
    return () => cancelAnimationFrame(frame.current);
  }, [editor]);

  const openLink = useCallback(() => {
    if (!editor || !shell.current) return;
    if (editor.isActive("codeBlock")) return;
    const { from } = editor.state.selection;
    const coords = editor.view.coordsAtPos(from);
    const box = shell.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(coords.left - box.left, box.width - 348));
    setLink({ top: coords.bottom - box.top + 8, left });
  }, [editor]);

  // Requests from keyboard shortcuts and node views.
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const onLink = () => openLink();
    const onFind = () => setFind((k) => (k ?? 0) + 1);
    const onReplace = (e: Event) => setImageDialog({ replacePos: (e as CustomEvent<{ pos: number }>).detail.pos });
    const onEditEmbed = (e: Event) => {
      const { pos, url, caption } = (e as CustomEvent<{ pos: number; url: string; caption: string }>).detail;
      setEmbedDialog({ kind: "embed", pos, url, caption });
    };
    const onEditVisual = (e: Event) => setVisualDialog((e as CustomEvent<VisualDialogState>).detail);
    dom.addEventListener(EDIT_VISUAL_EVENT, onEditVisual);
    dom.addEventListener(OPEN_LINK_EVENT, onLink);
    dom.addEventListener(OPEN_FIND_EVENT, onFind);
    dom.addEventListener(REPLACE_IMAGE_EVENT, onReplace);
    dom.addEventListener(EDIT_EMBED_EVENT, onEditEmbed);
    return () => {
      dom.removeEventListener(EDIT_VISUAL_EVENT, onEditVisual);
      dom.removeEventListener(OPEN_LINK_EVENT, onLink);
      dom.removeEventListener(OPEN_FIND_EVENT, onFind);
      dom.removeEventListener(REPLACE_IMAGE_EVENT, onReplace);
      dom.removeEventListener(EDIT_EMBED_EVENT, onEditEmbed);
    };
  }, [editor, openLink]);

  // Full screen: Esc leaves it, and the page behind doesn't scroll.
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[role=dialog]")) setFullscreen(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  if (!editor) {
    return <div className="h-[420px] animate-pulse rounded-lg border border-line bg-paper" aria-hidden="true" />;
  }

  const insert = (kind: InsertKind) => {
    switch (kind) {
      case "image":
        setImageDialog({});
        return;
      case "video":
        setEmbedDialog({ kind: "video" });
        return;
      case "embed":
        setEmbedDialog({ kind: "embed" });
        return;
      case "table":
        editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        return;
      case "chart":
      case "stats":
      case "tabs":
      case "scroll":
        setVisualDialog({ visual: blankVisual(kind) });
        return;
      case "animatedTable":
        editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).updateAttributes("table", { animated: true }).run();
        return;
      case "animatedQuote":
        setBlock(editor, "pullQuote");
        editor.commands.updateAttributes("pullQuote", { animated: true });
        return;
      case "divider":
        editor.chain().focus().setHorizontalRule().run();
        return;
      default:
        setBlock(editor, kind);
    }
  };

  const chooseImages = (images: ImageChoice[]) => {
    const pos = imageDialog?.replacePos;
    if (pos !== undefined) {
      const node = editor.state.doc.nodeAt(pos);
      const [image] = images;
      if (node?.type.name === "image" && image) {
        editor.view.dispatch(
          editor.state.tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            mediaId: image.mediaId,
            src: image.src,
            alt: image.alt || node.attrs.alt,
            caption: image.caption || node.attrs.caption,
            credit: image.credit || node.attrs.credit,
          }),
        );
        editor.commands.focus();
      }
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent(images.map((image) => ({ type: "image", attrs: { description: "", align: "center", width: 100, ...image } })))
      .run();
  };

  const submitEmbed = ({ url, caption }: { url: string; caption: string }) => {
    const pos = embedDialog?.pos;
    setEmbedDialog(null);
    if (pos !== undefined) {
      const node = editor.state.doc.nodeAt(pos);
      if (node?.type.name === "embed") editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, url, caption }));
      editor.commands.focus();
      return;
    }
    editor.chain().focus().insertEmbed({ url, caption }).run();
  };

  const submitVisual = (visual: Visual) => {
    const pos = visualDialog?.pos;
    setVisualDialog(null);
    if (pos !== undefined) {
      if (editor.state.doc.nodeAt(pos)?.type.name === "dataBlock") editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, visual));
      editor.commands.focus();
      return;
    }
    editor.chain().focus().insertContent({ type: "dataBlock", attrs: visual }).run();
  };

  return (
    <div
      ref={shell}
      onKeyDownCapture={touch}
      onBeforeInputCapture={touch}
      onPointerDownCapture={touch}
      onPasteCapture={touch}
      onDropCapture={touch}
      onCutCapture={touch}
      className={cn(
        "rte relative flex flex-col bg-surface",
        fullscreen ? "fixed inset-0 z-[55]" : cn("rounded-lg border", invalid ? "border-danger" : "border-line"),
      )}
    >
      <div className={cn("sticky z-30 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85", fullscreen ? "top-0" : "top-14 rounded-t-lg")}>
        <Toolbar
          editor={editor}
          className={fullscreen ? "mx-auto max-w-[1100px]" : undefined}
          actions={{
            onLink: openLink,
            onImage: () => setImageDialog({}),
            onVideo: () => setEmbedDialog({ kind: "video" }),
            onEmbed: () => setEmbedDialog({ kind: "embed" }),
            onInsert: insert,
            onFind: () => setFind((k) => (k ?? 0) + 1),
            onShortcuts: () => setShortcuts(true),
            fullscreen,
            onFullscreen: () => setFullscreen((v) => !v),
            expanded,
            onExpand: () => setExpanded((v) => !v),
          }}
        />
        {find !== null && <FindReplaceBar editor={editor} focusKey={find} onClose={() => setFind(null)} />}
      </div>

      <div className={cn(fullscreen ? "min-h-0 flex-1 overflow-y-auto" : !expanded && "max-h-[340px] overflow-y-auto")}>
        <div ref={body} className={cn("relative py-6 pl-4 pr-4 sm:pl-14 sm:pr-8", fullscreen && "mx-auto max-w-[860px] py-10")} onClick={(e) => e.target === e.currentTarget && editor.commands.focus("end")}>
          <div className="hidden sm:block">
            <BlockHandle editor={editor} container={body} onInsert={insert} />
          </div>
          <EditorContent editor={editor} />
        </div>
      </div>

      <StatusBar
        editor={editor}
        status={status}
        statusDetail={statusDetail}
        uploading={uploading}
        className={cn("border-t border-line bg-paper/60", fullscreen ? "" : "rounded-b-lg")}
      />

      {!link && <TextBubbleMenu editor={editor} onLink={openLink} />}
      <TableBubbleMenu editor={editor} />
      {link && <LinkEditor editor={editor} position={link} onClose={() => setLink(null)} />}
      {imageDialog && <ImageDialog replacing={imageDialog.replacePos !== undefined} onClose={() => setImageDialog(null)} onChoose={chooseImages} />}
      {embedDialog && <EmbedDialog state={embedDialog} onClose={() => setEmbedDialog(null)} onSubmit={submitEmbed} />}
      {visualDialog && <VisualDialog state={visualDialog} onClose={() => setVisualDialog(null)} onSubmit={submitVisual} />}
      <ShortcutsDialog open={shortcuts} onClose={() => setShortcuts(false)} />
    </div>
  );
}
