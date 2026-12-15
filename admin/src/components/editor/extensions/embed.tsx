"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { ExternalLinkIcon, Link2Icon, PencilIcon, Trash2Icon } from "lucide-react";
import { cn } from "@/utils/cn";
import { embedInfo, PROVIDER_LABEL } from "../embeds";
import { ToolbarButton } from "../ui";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    embed: {
      insertEmbed: (attrs: { url: string; caption?: string }) => ReturnType;
    };
  }
}

/** Asks the editor shell to open the embed dialog to change this embed's URL. */
export const EDIT_EMBED_EVENT = "rte:edit-embed";

export function EmbedPreview({ url, className }: { url: string; className?: string }) {
  const info = embedInfo(url);
  if (!info) return <p className="p-4 text-[13px] text-danger">This address isn&apos;t a secure (https) link.</p>;
  if (info.provider === "link" || !info.src) {
    return (
      <div className={cn("flex items-center gap-3 rounded-md border border-line bg-paper p-3", className)}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-brand-soft text-brand">
          <Link2Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium text-ink">{new URL(url).hostname}</span>
          <span className="block truncate text-[12px] text-muted">{url}</span>
        </span>
      </div>
    );
  }
  if (info.provider === "video") {
    return <video src={info.src} controls preload="metadata" className={cn("w-full bg-black", className)} />;
  }
  return (
    <div
      className={cn("relative mx-auto w-full overflow-hidden bg-paper", className)}
      style={info.ratio ? { aspectRatio: String(info.ratio), maxWidth: info.ratio < 1 ? 340 : undefined } : { height: 520, maxWidth: 560 }}
    >
      <iframe
        src={info.src}
        title={`${PROVIDER_LABEL[info.provider]} embed`}
        className="absolute inset-0 h-full w-full border-0"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
        allow="encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

function EmbedView({ node, updateAttributes, deleteNode, selected, editor, getPos }: ReactNodeViewProps) {
  const url = String(node.attrs.url ?? "");
  const caption = String(node.attrs.caption ?? "");
  const info = embedInfo(url);
  const edit = () => {
    const pos = getPos();
    if (typeof pos === "number") editor.view.dom.dispatchEvent(new CustomEvent(EDIT_EMBED_EVENT, { bubbles: true, detail: { pos, url, caption } }));
  };

  return (
    <NodeViewWrapper className="group relative my-6" data-drag-handle>
      <div contentEditable={false} className={cn("rounded-sm", selected && "ring-2 ring-brand ring-offset-2")}>
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11.5px] font-medium text-muted">
          <span>{info ? PROVIDER_LABEL[info.provider] : "Embed"}</span>
          {editor.isEditable && (
            <span className={cn("flex items-center gap-0.5 transition-opacity", selected ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
              <ToolbarButton label="Change URL" onClick={edit}>
                <PencilIcon />
              </ToolbarButton>
              <a href={url} target="_blank" rel="noopener noreferrer" title="Open original" className="flex h-7 w-7 items-center justify-center rounded text-ink-2 hover:bg-paper [&_svg]:h-4 [&_svg]:w-4">
                <ExternalLinkIcon />
              </a>
              <ToolbarButton label="Delete embed" onClick={deleteNode} danger>
                <Trash2Icon />
              </ToolbarButton>
            </span>
          )}
        </div>
        {/* While editing, clicks select the block instead of playing the embed. */}
        <div className={cn(editor.isEditable && !selected && "pointer-events-none")}>
          <EmbedPreview url={url} />
        </div>
        {editor.isEditable ? (
          <input
            value={caption}
            onChange={(e) => updateAttributes({ caption: e.target.value })}
            placeholder="Add a caption…"
            aria-label="Embed caption"
            className="mt-2 w-full bg-transparent font-bn text-[13.5px] text-ink-2 placeholder:text-faint focus:outline-none"
          />
        ) : (
          caption && <p className="mt-2 text-[13px] text-muted">{caption}</p>
        )}
      </div>
    </NodeViewWrapper>
  );
}

/** Videos and posts from known providers (YouTube, Vimeo, Facebook, X, Instagram, TikTok, mp4); other links become link cards. */
export const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return { url: { default: "" }, caption: { default: "" } };
  },

  parseHTML() {
    return [{ tag: "div[data-type='embed']", getAttrs: (el) => ({ url: (el as HTMLElement).getAttribute("data-url") ?? "" }) }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes({ "data-type": "embed", "data-url": HTMLAttributes.url })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EmbedView);
  },

  addCommands() {
    return {
      insertEmbed:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { caption: "", ...attrs } }),
    };
  },
});
