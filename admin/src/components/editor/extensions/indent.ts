import { Extension } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      /** Nests a list item, or indents the paragraph / heading one step. */
      indent: () => ReturnType;
      outdent: () => ReturnType;
    };
  }
}

const TYPES = ["paragraph", "heading"];
const MAX = 6;

/**
 * Indentation: in a list, Tab / Shift+Tab nest and un-nest the item; anywhere
 * else they shift the paragraph or heading by one step (0–6). Inside a table
 * the table's own Tab handling (next cell) wins.
 */
export const Indent = Extension.create({
  name: "indent",

  addGlobalAttributes() {
    return [
      {
        types: TYPES,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el) => Math.min(MAX, Number(el.getAttribute("data-indent")) || 0),
            renderHTML: (attrs) => (attrs.indent ? { "data-indent": attrs.indent } : {}),
          },
        },
      },
    ];
  },

  addCommands() {
    const shift =
      (delta: number) =>
      () =>
      ({ editor, commands, tr, state, dispatch }: { editor: import("@tiptap/core").Editor; commands: import("@tiptap/core").SingleCommands; tr: import("@tiptap/pm/state").Transaction; state: import("@tiptap/pm/state").EditorState; dispatch?: (tr: import("@tiptap/pm/state").Transaction) => void }) => {
        if (editor.isActive("listItem")) {
          return delta > 0 ? commands.sinkListItem("listItem") : commands.liftListItem("listItem");
        }
        const { from, to } = state.selection;
        let changed = false;
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (!TYPES.includes(node.type.name)) return true;
          const current = Number(node.attrs.indent) || 0;
          const next = Math.max(0, Math.min(MAX, current + delta));
          if (next !== current) {
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
            changed = true;
          }
          return false;
        });
        if (changed && dispatch) dispatch(tr);
        return changed;
      };
    return { indent: shift(1), outdent: shift(-1) };
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => (this.editor.isActive("table") || this.editor.isActive("codeBlock") ? false : this.editor.commands.indent() || true),
      "Shift-Tab": () => (this.editor.isActive("table") ? false : this.editor.commands.outdent() || true),
    };
  },
});
