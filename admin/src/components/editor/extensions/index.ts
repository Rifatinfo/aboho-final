import { Extension, type Extensions } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { Table, TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";
import { moveBlock, topBlockPos } from "../blocks";
import { normalizeHref } from "../doc";
import { DataBlock } from "./data-block";
import { Embed } from "./embed";
import { FigureImage } from "./figure-image";
import { FindReplace } from "./find-replace";
import { Indent } from "./indent";
import { PullQuote } from "./pull-quote";

/** Asks the editor shell to open the link editor (Ctrl/⌘+K). */
export const OPEN_LINK_EVENT = "rte:open-link";
/** Asks the editor shell to open find & replace (Ctrl/⌘+F inside the editor). */
export const OPEN_FIND_EVENT = "rte:open-find";

const Shortcuts = Extension.create({
  name: "rteShortcuts",
  addKeyboardShortcuts() {
    const emit = (name: string) => {
      this.editor.view.dom.dispatchEvent(new CustomEvent(name, { bubbles: true }));
      return true;
    };
    const move = (dir: -1 | 1) => {
      const pos = topBlockPos(this.editor);
      if (pos !== null) moveBlock(this.editor, pos, dir);
      return true;
    };
    return {
      "Mod-k": () => emit(OPEN_LINK_EVENT),
      "Mod-f": () => emit(OPEN_FIND_EVENT),
      "Alt-Shift-ArrowUp": () => move(-1),
      "Alt-Shift-ArrowDown": () => move(1),
      // Leave the editor with the keyboard (Tab indents inside it).
      Escape: () => this.editor.commands.blur(),
    };
  },
});

const AnimatedTable = Table.extend({
  addAttributes() {
    // The website brings the rows in one by one.
    return { ...this.parent?.(), animated: { default: false, rendered: false } };
  },
});

/** Every extension of the article editor, in one place. */
export function buildExtensions({ placeholder }: { placeholder: string }): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        defaultProtocol: "https",
        isAllowedUri: (url) => normalizeHref(url) !== null,
        HTMLAttributes: { rel: "noopener noreferrer", target: null },
      },
      dropcursor: { color: "#0b4a63", width: 2 },
    }),
    TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center", "right", "justify"] }),
    TextStyleKit.configure({ lineHeight: false }),
    Highlight.configure({ multicolor: true }),
    Subscript,
    Superscript,
    TableKit.configure({ table: false }),
    AnimatedTable.configure({ resizable: true, cellMinWidth: 60 }),
    Indent,
    FigureImage,
    Embed,
    DataBlock,
    PullQuote,
    FindReplace,
    Shortcuts,
    CharacterCount,
    Placeholder.configure({
      placeholder: ({ node }) => (node.type.name === "heading" ? "শিরোনাম" : placeholder),
      includeChildren: false,
    }),
  ];
}
