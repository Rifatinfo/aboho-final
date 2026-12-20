import type { RichDoc, RichNode } from "@/types/cms";

const BLOCKS = new Set(["paragraph", "heading", "blockquote", "listItem", "codeBlock", "pullQuote", "tableCell", "tableHeader", "figcaption"]);

/** The readable text of a rich document, one entry per block. */
export function docToParagraphs(doc: RichDoc | null | undefined): string[] {
  const out: string[] = [];
  const walk = (node: RichNode, sink: string[]) => {
    if (node.type === "text") {
      sink.push(node.text ?? "");
      return;
    }
    if (node.type === "hardBreak") {
      sink.push(" ");
      return;
    }
    const isBlock = BLOCKS.has(node.type) && !(node.content ?? []).some((c) => BLOCKS.has(c.type));
    if (isBlock) {
      const parts: string[] = [];
      (node.content ?? []).forEach((c) => walk(c, parts));
      const text = parts.join("").replace(/\s+/g, " ").trim();
      if (text) out.push(text);
      return;
    }
    if (node.type === "image" || node.type === "figureImage") {
      const caption = (node.attrs?.caption as string | undefined) ?? (node.attrs?.alt as string | undefined);
      out.push(caption ? `[ছবি: ${caption}]` : "[ছবি]");
    }
    (node.content ?? []).forEach((c) => walk(c, sink));
  };
  (doc?.content ?? []).forEach((n) => walk(n, out));
  return out;
}

export type DiffPart = { kind: "same" | "added" | "removed"; text: string };

const tokenize = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];

/** Word-level difference between two texts (whitespace kept so the result reads naturally). */
export function diffWords(before: string, after: string): DiffPart[] {
  const a = tokenize(before);
  const b = tokenize(after);
  // Trim the common start and end: most edits are local.
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const parts: DiffPart[] = [];
  const push = (kind: DiffPart["kind"], text: string) => {
    if (!text) return;
    const last = parts[parts.length - 1];
    if (last?.kind === kind) last.text += text;
    else parts.push({ kind, text });
  };
  push("same", a.slice(0, start).join(""));

  if (midA.length * midB.length > 2_500_000) {
    // Too large to align word by word: show it as replaced.
    push("removed", midA.join(""));
    push("added", midB.join(""));
  } else {
    // Longest common subsequence, then walk it.
    const n = midA.length;
    const m = midB.length;
    const table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        table[i]![j] = midA[i] === midB[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        push("same", midA[i]!);
        i += 1;
        j += 1;
      } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
        push("removed", midA[i]!);
        i += 1;
      } else {
        push("added", midB[j]!);
        j += 1;
      }
    }
    while (i < n) push("removed", midA[i++]!);
    while (j < m) push("added", midB[j++]!);
  }
  push("same", a.slice(endA).join(""));
  return parts;
}

/** Counts of words added and removed. */
export function diffStats(parts: DiffPart[]) {
  const count = (kind: DiffPart["kind"]) =>
    parts.filter((p) => p.kind === kind).reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
  return { added: count("added"), removed: count("removed") };
}
