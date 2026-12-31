"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pullQuote: {
      /** Turns the current block into a pull quote, or back into a paragraph. */
      togglePullQuote: () => ReturnType;
    };
  }
}

function PullQuoteView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const cite = String(node.attrs.cite ?? "");
  return (
    <NodeViewWrapper as="aside" className="rte-pull-quote" data-type="pull-quote">
      <NodeViewContent<"p"> as="p" className="rte-pull-quote-text" />
      {editor.isEditable ? (
        <>
        <input
          contentEditable={false}
          value={cite}
          onChange={(e) => updateAttributes({ cite: e.target.value })}
          placeholder="— Who said it (optional)"
          aria-label="Quote attribution"
          className="mt-2 w-full bg-transparent font-bn text-[13.5px] text-muted placeholder:text-faint focus:outline-none"
        />
        <label contentEditable={false} className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-muted">
          <input type="checkbox" checked={node.attrs.animated === true} onChange={(e) => updateAttributes({ animated: e.target.checked })} className="accent-[var(--brand)]" />
          Animate on the site
        </label>
        </>
      ) : (
        cite && <p className="mt-2 text-[13.5px] text-muted">— {cite}</p>
      )}
    </NodeViewWrapper>
  );
}

/** A large, highlighted quote that stands out from the article text. */
export const PullQuote = Node.create({
  name: "pullQuote",
  group: "block",
  content: "inline*",
  marks: "bold italic link",
  defining: true,

  addAttributes() {
    return { cite: { default: "" }, animated: { default: false, rendered: false } };
  },

  parseHTML() {
    return [{ tag: "aside[data-type='pull-quote']", contentElement: "p" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["aside", mergeAttributes({ "data-type": "pull-quote" }, HTMLAttributes), ["p", 0]];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PullQuoteView);
  },

  addCommands() {
    return {
      togglePullQuote:
        () =>
        ({ commands, editor }) =>
          editor.isActive(this.name) ? commands.setParagraph() : commands.setNode(this.name),
    };
  },
});
