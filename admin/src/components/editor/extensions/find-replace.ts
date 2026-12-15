import { Extension } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export interface FindReplaceStorage {
  term: string;
  caseSensitive: boolean;
  results: { from: number; to: number }[];
  index: number;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    findReplace: {
      setSearchTerm: (term: string) => ReturnType;
      setCaseSensitive: (value: boolean) => ReturnType;
      findNext: () => ReturnType;
      findPrevious: () => ReturnType;
      replaceCurrent: (replacement: string) => ReturnType;
      replaceAll: (replacement: string) => ReturnType;
    };
  }
  interface Storage {
    findReplace: FindReplaceStorage;
  }
}

const key = new PluginKey<DecorationSet>("findReplace");

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Matches inside each text block, also across bold/italic/link boundaries. */
function search(doc: PMNode, term: string, caseSensitive: boolean) {
  const results: { from: number; to: number }[] = [];
  if (!term) return results;
  const pattern = new RegExp(escape(term), caseSensitive ? "gu" : "giu");
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    let text = "";
    node.forEach((child) => {
      // Non-text inline nodes (line breaks) take one position: keep offsets aligned.
      text += child.isText ? child.text : "￼";
    });
    for (const match of text.matchAll(pattern)) {
      if (!match[0]) continue;
      const from = pos + 1 + (match.index ?? 0);
      results.push({ from, to: from + match[0].length });
    }
    return false;
  });
  return results;
}

/** Find & replace with highlighted matches; the bar UI lives in find-replace-bar.tsx. */
export const FindReplace = Extension.create<object, FindReplaceStorage>({
  name: "findReplace",

  addStorage() {
    return { term: "", caseSensitive: false, results: [], index: 0 };
  },

  addCommands() {
    const refresh = (tr: import("@tiptap/pm/state").Transaction) => tr.setMeta(key, { refresh: true });
    const reveal = (editor: import("@tiptap/core").Editor) => {
      const match = this.storage.results[this.storage.index];
      if (!match) return;
      const dom = editor.view.domAtPos(match.from).node;
      const el = dom instanceof Element ? dom : dom.parentElement;
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    return {
      setSearchTerm:
        (term) =>
        ({ tr, dispatch }) => {
          if (!dispatch) return true;
          this.storage.term = term;
          this.storage.index = 0;
          dispatch(refresh(tr));
          return true;
        },
      setCaseSensitive:
        (value) =>
        ({ tr, dispatch }) => {
          if (!dispatch) return true;
          this.storage.caseSensitive = value;
          this.storage.index = 0;
          dispatch(refresh(tr));
          return true;
        },
      findNext:
        () =>
        ({ editor, tr, dispatch }) => {
          const total = this.storage.results.length;
          if (!total) return false;
          if (!dispatch) return true;
          this.storage.index = (this.storage.index + 1) % total;
          dispatch(refresh(tr));
          reveal(editor);
          return true;
        },
      findPrevious:
        () =>
        ({ editor, tr, dispatch }) => {
          const total = this.storage.results.length;
          if (!total) return false;
          if (!dispatch) return true;
          this.storage.index = (this.storage.index - 1 + total) % total;
          dispatch(refresh(tr));
          reveal(editor);
          return true;
        },
      replaceCurrent:
        (replacement) =>
        ({ tr, dispatch }) => {
          const match = this.storage.results[this.storage.index];
          if (!match) return false;
          if (dispatch) {
            if (replacement) tr.insertText(replacement, match.from, match.to);
            else tr.delete(match.from, match.to);
            dispatch(refresh(tr));
          }
          return true;
        },
      replaceAll:
        (replacement) =>
        ({ tr, dispatch }) => {
          const results = this.storage.results;
          if (!results.length) return false;
          if (dispatch) {
            // Back to front, so earlier positions stay valid.
            [...results].reverse().forEach(({ from, to }) => (replacement ? tr.insertText(replacement, from, to) : tr.delete(from, to)));
            this.storage.index = 0;
            dispatch(refresh(tr));
          }
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const storage = this.storage;
    return [
      new Plugin<DecorationSet>({
        key,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            if (!tr.docChanged && !tr.getMeta(key)) return old.map(tr.mapping, tr.doc);
            storage.results = search(tr.doc, storage.term, storage.caseSensitive);
            if (storage.index >= storage.results.length) storage.index = 0;
            return DecorationSet.create(
              tr.doc,
              storage.results.map(({ from, to }, i) => Decoration.inline(from, to, { class: i === storage.index ? "rte-match rte-match-current" : "rte-match" })),
            );
          },
        },
        props: {
          decorations(state) {
            return key.getState(state);
          },
        },
      }),
    ];
  },
});
