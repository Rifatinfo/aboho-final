import { z } from "zod";
import type { MediaRef } from "../media/media.mapper.js";
import { legacyBodySchema, type ContentBlock } from "./content-blocks.js";
import { cleanVisual, resolveVisual, visualImageIds, visualText } from "./content-visual.js";

/**
 * Rich text is stored as a ProseMirror/TipTap document (JSON), never as HTML.
 * Everything that comes in is rebuilt from an allowlist: unknown nodes and
 * marks are dropped, and every attribute is checked (safe link schemes, known
 * colours, sizes and fonts, embeds only from known providers). The website
 * renders the result as React elements, so stored content can't add markup or
 * scripts to a page.
 *
 * Bodies saved by the earlier block editor (an array of blocks) are still
 * accepted and converted on read.
 */

export interface RichMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface RichNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  marks?: RichMark[];
  text?: string;
}

export interface RichDoc {
  type: "doc";
  content: RichNode[];
}

// ─── Allowed values (keep in step with the admin editor and the website) ─────

export const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "40px"] as const;
export const FONT_FAMILIES = ["Purno", "Georgia, serif", "system-ui, sans-serif", "ui-monospace, monospace"] as const;
const ALIGNS = ["left", "center", "right", "justify"] as const;
const IMAGE_ALIGNS = ["left", "center", "right"] as const;

const MAX_NODES = 20_000;
const MAX_DEPTH = 24;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const str = (value: unknown, max: number): string => (typeof value === "string" ? value.slice(0, max) : "");
const int = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};
const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T | null =>
  typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;

/** http(s), mailto: and tel: links, site-relative paths and #anchors. */
export function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (!href || href.length > 2000) return null;
  if (href.startsWith("#")) return href;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^(mailto|tel):/i.test(href)) return href;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

// ─── Embeds ──────────────────────────────────────────────────────────────────

export type EmbedProvider = "youtube" | "vimeo" | "facebook" | "x" | "instagram" | "tiktok" | "video" | "link";

export interface EmbedInfo {
  provider: EmbedProvider;
  /** iframe (or <video>) source, built from the parsed id: never the raw URL. */
  src: string | null;
  /** Width / height of the player; null for posts with their own height. */
  ratio: number | null;
}

/** Recognises the providers we embed. Anything else is shown as a link. */
export function embedInfo(raw: string): EmbedInfo | null {
  const href = httpsUrl(raw);
  if (!href) return null;
  const url = new URL(href);
  const host = url.hostname.replace(/^(www|m|mobile)\./, "");
  const path = url.pathname;

  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be"
        ? path.slice(1).split("/")[0]
        : (url.searchParams.get("v") ?? /^\/(?:embed|shorts|live)\/([^/?#]+)/.exec(path)?.[1]);
    if (id && /^[\w-]{11}$/.test(id)) return { provider: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, ratio: 16 / 9 };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = /\/(?:video\/)?(\d{6,12})(?:$|\/)/.exec(path)?.[1];
    if (id) return { provider: "vimeo", src: `https://player.vimeo.com/video/${id}`, ratio: 16 / 9 };
  }
  if (host === "facebook.com" || host === "fb.watch") {
    const isVideo = host === "fb.watch" || /\/(videos|watch|reel)\b/.test(path) || url.searchParams.has("v");
    const plugin = isVideo ? "video" : "post";
    return {
      provider: "facebook",
      src: `https://www.facebook.com/plugins/${plugin}.php?href=${encodeURIComponent(href)}&show_text=${isVideo ? "false" : "true"}&width=560`,
      ratio: isVideo ? 16 / 9 : null,
    };
  }
  if (host === "x.com" || host === "twitter.com") {
    const id = /\/status(?:es)?\/(\d{5,25})/.exec(path)?.[1];
    if (id) return { provider: "x", src: `https://platform.twitter.com/embed/Tweet.html?id=${id}`, ratio: null };
  }
  if (host === "instagram.com") {
    const match = /^\/(p|reel|tv)\/([\w-]{5,40})/.exec(path);
    if (match) return { provider: "instagram", src: `https://www.instagram.com/${match[1]}/${match[2]}/embed`, ratio: null };
  }
  if (host === "tiktok.com") {
    const id = /\/video\/(\d{8,25})/.exec(path)?.[1];
    if (id) return { provider: "tiktok", src: `https://www.tiktok.com/embed/v2/${id}`, ratio: 9 / 16 };
  }
  if (/\.(mp4|webm)$/i.test(path)) return { provider: "video", src: href, ratio: 16 / 9 };
  return { provider: "link", src: null, ratio: null };
}

// ─── Sanitizer ───────────────────────────────────────────────────────────────

class Budget {
  nodes = 0;
  take() {
    this.nodes += 1;
    if (this.nodes > MAX_NODES) throw new BodyTooLargeError();
  }
}

export class BodyTooLargeError extends Error {
  constructor() {
    super(`The body is too long (more than ${MAX_NODES.toLocaleString("en")} elements)`);
  }
}

const SIMPLE_MARKS = new Set(["bold", "italic", "underline", "strike", "code", "subscript", "superscript"]);

function cleanMarks(raw: unknown, inCode: boolean): RichMark[] | undefined {
  if (inCode || !Array.isArray(raw)) return undefined;
  const out: RichMark[] = [];
  const seen = new Set<string>();
  for (const mark of raw) {
    if (!mark || typeof mark !== "object") continue;
    const { type, attrs = {} } = mark as { type?: unknown; attrs?: Record<string, unknown> };
    if (typeof type !== "string" || seen.has(type)) continue;
    let clean: RichMark | null = null;
    if (SIMPLE_MARKS.has(type)) clean = { type };
    else if (type === "link") {
      const href = safeHref(attrs["href"]);
      if (href) clean = { type, attrs: { href, target: attrs["target"] === "_blank" ? "_blank" : null } };
    } else if (type === "textStyle") {
      const a: Record<string, string> = {};
      if (typeof attrs["color"] === "string" && HEX.test(attrs["color"])) a["color"] = attrs["color"];
      if (typeof attrs["backgroundColor"] === "string" && HEX.test(attrs["backgroundColor"])) a["backgroundColor"] = attrs["backgroundColor"];
      const size = oneOf(attrs["fontSize"], FONT_SIZES);
      if (size) a["fontSize"] = size;
      const family = oneOf(attrs["fontFamily"], FONT_FAMILIES);
      if (family) a["fontFamily"] = family;
      if (Object.keys(a).length) clean = { type, attrs: a };
    } else if (type === "highlight") {
      const color = typeof attrs["color"] === "string" && HEX.test(attrs["color"]) ? attrs["color"] : null;
      clean = { type, attrs: { color } };
    }
    if (clean) {
      seen.add(type);
      out.push(clean);
    }
  }
  return out.length ? out : undefined;
}

function cleanInline(raw: unknown, budget: Budget, inCode = false): RichNode[] {
  if (!Array.isArray(raw)) return [];
  const out: RichNode[] = [];
  for (const node of raw) {
    if (!node || typeof node !== "object") continue;
    const n = node as RichNode;
    if (n.type === "text" && typeof n.text === "string" && n.text.length) {
      budget.take();
      const marks = cleanMarks(n.marks, inCode);
      out.push({ type: "text", text: n.text.slice(0, 20_000), ...(marks && { marks }) });
    } else if (n.type === "hardBreak") {
      budget.take();
      out.push(inCode ? { type: "text", text: "\n" } : { type: "hardBreak" });
    }
  }
  return out;
}

const blockAttrs = (attrs: Record<string, unknown> = {}) => {
  const textAlign = oneOf(attrs["textAlign"], ALIGNS);
  const indent = int(attrs["indent"], 0, 6, 0);
  return { textAlign: textAlign && textAlign !== "left" ? textAlign : null, indent };
};

const emptyParagraph = (): RichNode => ({ type: "paragraph", attrs: { textAlign: null, indent: 0 }, content: [] });

function cleanBlocks(raw: unknown, budget: Budget, depth: number): RichNode[] {
  if (!Array.isArray(raw) || depth > MAX_DEPTH) return [];
  return raw.flatMap((node) => {
    const clean = cleanBlock(node, budget, depth);
    return clean ? [clean] : [];
  });
}

function cleanListItems(raw: unknown, budget: Budget, depth: number): RichNode[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((node) => {
    if (!node || typeof node !== "object" || (node as RichNode).type !== "listItem") return [];
    budget.take();
    const content = cleanBlocks((node as RichNode).content, budget, depth + 1);
    // A list item starts with a paragraph (TipTap's schema requires it).
    if (content[0]?.type !== "paragraph") content.unshift(emptyParagraph());
    return [{ type: "listItem", content }];
  });
}

function cleanBlock(raw: unknown, budget: Budget, depth: number): RichNode | null {
  if (!raw || typeof raw !== "object") return null;
  const node = raw as RichNode;
  const attrs = (node.attrs ?? {}) as Record<string, unknown>;
  budget.take();
  switch (node.type) {
    case "paragraph":
      return { type: "paragraph", attrs: blockAttrs(attrs), content: cleanInline(node.content, budget) };
    case "heading":
      return { type: "heading", attrs: { ...blockAttrs(attrs), level: int(attrs["level"], 1, 6, 2) }, content: cleanInline(node.content, budget) };
    case "blockquote": {
      const content = cleanBlocks(node.content, budget, depth + 1);
      return { type: "blockquote", content: content.length ? content : [emptyParagraph()] };
    }
    case "pullQuote":
      return { type: "pullQuote", attrs: { cite: str(attrs["cite"], 300), animated: attrs["animated"] === true }, content: cleanInline(node.content, budget) };
    case "codeBlock": {
      const language = typeof attrs["language"] === "string" && /^[a-z0-9+#.-]{1,20}$/i.test(attrs["language"]) ? attrs["language"] : null;
      return { type: "codeBlock", attrs: { language }, content: cleanInline(node.content, budget, true) };
    }
    case "bulletList":
    case "orderedList": {
      const items = cleanListItems(node.content, budget, depth);
      if (!items.length) return null;
      return {
        type: node.type,
        ...(node.type === "orderedList" && { attrs: { start: int(attrs["start"], 1, 100_000, 1) } }),
        content: items,
      };
    }
    case "horizontalRule":
      return { type: "horizontalRule" };
    case "image": {
      const mediaId = typeof attrs["mediaId"] === "string" && UUID.test(attrs["mediaId"]) ? attrs["mediaId"] : null;
      const src = mediaId ? null : httpsUrl(attrs["src"]);
      if (!mediaId && !src) return null;
      return {
        type: "image",
        attrs: {
          mediaId,
          src,
          alt: str(attrs["alt"], 500),
          caption: str(attrs["caption"], 1000),
          credit: str(attrs["credit"], 300),
          description: str(attrs["description"], 2000),
          align: oneOf(attrs["align"], IMAGE_ALIGNS) ?? "center",
          width: int(attrs["width"], 10, 100, 100),
        },
      };
    }
    case "embed": {
      const url = httpsUrl(attrs["url"]);
      if (!url) return null;
      return { type: "embed", attrs: { url, caption: str(attrs["caption"], 1000) } };
    }
    case "dataBlock": {
      const visual = cleanVisual(attrs["kind"], attrs["data"]);
      return visual ? { type: "dataBlock", attrs: { ...visual } } : null;
    }
    case "table": {
      const rows = (Array.isArray(node.content) ? node.content : []).flatMap((row: RichNode) => {
        if (!row || row.type !== "tableRow") return [];
        budget.take();
        const cells = (Array.isArray(row.content) ? row.content : []).flatMap((cell: RichNode) => {
          if (!cell || (cell.type !== "tableCell" && cell.type !== "tableHeader")) return [];
          budget.take();
          const a = (cell.attrs ?? {}) as Record<string, unknown>;
          const colwidth = Array.isArray(a["colwidth"]) ? a["colwidth"].map((w) => int(w, 20, 2000, 100)).slice(0, 20) : null;
          const content = cleanBlocks(cell.content, budget, depth + 2);
          return [
            {
              type: cell.type,
              attrs: { colspan: int(a["colspan"], 1, 20, 1), rowspan: int(a["rowspan"], 1, 50, 1), colwidth },
              content: content.length ? content : [emptyParagraph()],
            },
          ];
        });
        return cells.length ? [{ type: "tableRow", content: cells }] : [];
      });
      return rows.length ? { type: "table", attrs: { animated: attrs["animated"] === true }, content: rows } : null;
    }
    default:
      return null;
  }
}

/** Rebuilds a document from the allowlist. Throws only when it is far too large. */
export function sanitizeDoc(value: unknown): RichDoc {
  const content = value && typeof value === "object" ? (value as { content?: unknown }).content : undefined;
  return { type: "doc", content: cleanBlocks(content, new Budget(), 0) };
}

const isDocShape = (value: unknown): value is { type: "doc" } =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value) && (value as { type?: unknown }).type === "doc";

// ─── The earlier block format ────────────────────────────────────────────────

/** **bold**, *italic* and [label](url) from the old editor → text nodes with marks. */
function inlineFromMarkdown(text: string): RichNode[] {
  const out: RichNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]*)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  const push = (value: string, marks?: RichMark[]) => value && out.push({ type: "text", text: value, ...(marks && { marks }) });
  while ((match = pattern.exec(text))) {
    push(text.slice(last, match.index));
    if (match[1]) push(match[1], [{ type: "bold" }]);
    else if (match[2]) push(match[2], [{ type: "italic" }]);
    else if (match[3] && match[4]) {
      const href = safeHref(match[4]);
      push(match[3], href ? [{ type: "link", attrs: { href, target: href.startsWith("http") ? "_blank" : null } }] : undefined);
    }
    last = pattern.lastIndex;
  }
  push(text.slice(last));
  return out;
}

const paragraph = (text: string): RichNode => ({ ...emptyParagraph(), content: inlineFromMarkdown(text) });

export function legacyToDoc(blocks: ContentBlock[]): RichDoc {
  const content = blocks.map((block): RichNode => {
    switch (block.type) {
      case "paragraph":
        return paragraph(block.text);
      case "heading":
        return { type: "heading", attrs: { textAlign: null, indent: 0, level: block.level }, content: inlineFromMarkdown(block.text) };
      case "quote":
        return { type: "pullQuote", attrs: { cite: block.cite ?? "" }, content: inlineFromMarkdown(block.text) };
      case "list":
        return {
          type: block.ordered ? "orderedList" : "bulletList",
          ...(block.ordered && { attrs: { start: 1 } }),
          content: block.items.map((item) => ({ type: "listItem", content: [paragraph(item)] })),
        };
      case "image":
        return {
          type: "image",
          attrs: { mediaId: block.imageId, src: null, alt: block.alt ?? "", caption: block.caption ?? "", credit: "", description: "", align: "center", width: 100 },
        };
      case "embed":
        return { type: "embed", attrs: { url: block.url, caption: block.caption ?? "" } };
      default:
        return { type: "horizontalRule" };
    }
  });
  return sanitizeDoc({ type: "doc", content });
}

/** Any stored body (document, old block list, null) → a clean document. */
export function toDoc(value: unknown): RichDoc {
  if (isDocShape(value)) {
    try {
      return sanitizeDoc(value);
    } catch {
      return { type: "doc", content: [] };
    }
  }
  const legacy = legacyBodySchema.safeParse(value);
  return legacy.success ? legacyToDoc(legacy.data) : { type: "doc", content: [] };
}

/** Request validation: a document or the old block list, stored as a document. */
export const richBodySchema = z.unknown().transform((value, ctx): RichDoc => {
  if (value === null || value === undefined) return { type: "doc", content: [] };
  if (isDocShape(value)) {
    try {
      return sanitizeDoc(value);
    } catch (error) {
      ctx.addIssue({ code: "custom", message: error instanceof Error ? error.message : "Invalid body" });
      return z.NEVER;
    }
  }
  const legacy = legacyBodySchema.safeParse(value);
  if (legacy.success) return legacyToDoc(legacy.data);
  ctx.addIssue({ code: "custom", message: "The body must be a rich-text document" });
  return z.NEVER;
});

// ─── Reading a document ──────────────────────────────────────────────────────

function textOf(node: RichNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(textOf).join("");
}

/**
 * The body as plain paragraphs, for frontend components that render
 * `body: string[]` and for search. Every text block becomes its own line.
 */
export function docToParagraphs(doc: RichDoc): string[] {
  const out: string[] = [];
  const walk = (nodes: RichNode[], prefix = "") => {
    for (const node of nodes) {
      switch (node.type) {
        case "paragraph":
        case "heading":
        case "codeBlock": {
          const text = textOf(node).trim();
          if (text) out.push(prefix + text);
          break;
        }
        case "pullQuote": {
          const text = textOf(node).trim();
          const cite = typeof node.attrs?.["cite"] === "string" && node.attrs["cite"] ? ` — ${node.attrs["cite"]}` : "";
          if (text) out.push(`“${text}”${cite}`);
          break;
        }
        case "bulletList":
        case "orderedList":
          (node.content ?? []).forEach((item, index) =>
            walk(item.content ?? [], node.type === "orderedList" ? `${Number(node.attrs?.["start"] ?? 1) + index}. ` : "• "),
          );
          break;
        case "image": {
          const caption = typeof node.attrs?.["caption"] === "string" ? node.attrs["caption"].trim() : "";
          if (caption) out.push(caption);
          break;
        }
        case "dataBlock":
          out.push(...visualText(node.attrs?.["data"]));
          break;
        default:
          walk(node.content ?? []);
      }
    }
  };
  walk(doc.content);
  return out;
}

export const docPlainText = (doc: RichDoc) => docToParagraphs(doc).join("\n\n");

/** True when there is no text, image, embed, table or animated block in it. */
export function isDocEmpty(doc: RichDoc): boolean {
  const hasContent = (nodes: RichNode[]): boolean =>
    nodes.some((n) =>
      n.type === "text" ? Boolean(n.text?.trim()) : ["image", "embed", "table", "horizontalRule", "dataBlock"].includes(n.type) || hasContent(n.content ?? []),
    );
  return !hasContent(doc.content);
}

export function docImageIds(doc: RichDoc): string[] {
  const ids: string[] = [];
  const walk = (nodes: RichNode[]) => {
    for (const node of nodes) {
      if (node.type === "image" && typeof node.attrs?.["mediaId"] === "string") ids.push(node.attrs["mediaId"]);
      if (node.type === "dataBlock") ids.push(...visualImageIds(node.attrs?.["data"]));
      if (node.content) walk(node.content);
    }
  };
  walk(doc.content);
  return ids;
}

/** Estimated reading time at ~200 words per minute (minimum 1). */
export function docReadMinutes(doc: RichDoc): number {
  const words = docPlainText(doc).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * Adds what renderers need: the current URL (and library alt/caption) of media
 * images, and the player source of embeds.
 */
export function resolveDoc(doc: RichDoc, images: Map<string, MediaRef>): RichDoc {
  const walk = (nodes: RichNode[]): RichNode[] =>
    nodes.map((node) => {
      if (node.type === "image") {
        const attrs = { ...node.attrs };
        const media = typeof attrs["mediaId"] === "string" ? images.get(attrs["mediaId"]) : undefined;
        if (media) {
          attrs["src"] = media.url;
          attrs["imageWidth"] = media.width;
          attrs["imageHeight"] = media.height;
          if (!attrs["alt"]) attrs["alt"] = media.alt ?? "";
        }
        return { ...node, attrs };
      }
      if (node.type === "embed") {
        const info = embedInfo(String(node.attrs?.["url"] ?? ""));
        return { ...node, attrs: { ...node.attrs, provider: info?.provider ?? "link", src: info?.src ?? null, ratio: info?.ratio ?? null } };
      }
      if (node.type === "dataBlock") {
        const image = (id: string) => {
          const media = images.get(id);
          return media && { id, url: media.url, alt: media.alt, width: media.width, height: media.height };
        };
        return { ...node, attrs: { ...node.attrs, data: resolveVisual(node.attrs?.["data"] as Record<string, unknown>, image) } };
      }
      return node.content ? { ...node, content: walk(node.content) } : node;
    });
  return { type: "doc", content: walk(doc.content) };
}

/** Plain paragraphs → a document (used when importing the old static content). */
export function paragraphsToDoc(paragraphs: string[], quote?: string): RichDoc {
  const content = paragraphs.map((text) => ({ ...emptyParagraph(), content: text ? [{ type: "text", text }] : [] }));
  if (quote) content.splice(Math.min(2, content.length), 0, { type: "pullQuote", attrs: { cite: "" }, content: [{ type: "text", text: quote }] });
  return sanitizeDoc({ type: "doc", content });
}
