import { Fragment, type CSSProperties, type ReactNode } from "react";
import { DataBlock } from "./visual/DataBlock";
import { Entrance } from "./visual/shared";
import type { CmsDoc, CmsDocMark, CmsDocNode } from "@/types/cms";

/**
 * Renders the article body written in the CMS editor (a TipTap / ProseMirror
 * document). Everything becomes React elements — never injected HTML — and
 * every link, colour, size and embed address is checked again here, so the
 * stored document can't add scripts or arbitrary styles to the page.
 */

const QUOTE_STYLE = {
  news: "border-l-4 border-brand py-1 pl-5 font-display text-xl font-semibold leading-snug text-brand md:text-2xl",
  journal: "border-y-2 border-ink py-6 text-center font-display text-2xl font-bold leading-snug text-ink md:text-[28px]",
};
const DROP_CAP =
  "first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:font-black first-letter:leading-[0.9] first-letter:text-brand";

const HEX = /^#[0-9a-f]{6}$/i;
const FONT_SIZES = new Set(["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "40px"]);
const FONT_FAMILIES = new Set(["Purno", "Georgia, serif", "system-ui, sans-serif", "ui-monospace, monospace"]);
const ALIGNS = new Set(["center", "right", "justify"]);

/** Only these players may be framed into an article. */
const FRAME_ORIGINS = [
  "https://www.youtube-nocookie.com/embed/",
  "https://player.vimeo.com/video/",
  "https://www.facebook.com/plugins/",
  "https://platform.twitter.com/embed/",
  "https://www.instagram.com/",
  "https://www.tiktok.com/embed/",
];

function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (href.startsWith("#") || (href.startsWith("/") && !href.startsWith("//"))) return href;
  if (/^(mailto|tel):/i.test(href)) return href;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function httpsSrc(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function webSrc(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const str = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown, min: number, max: number, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback);

// ─── Inline ──────────────────────────────────────────────────────────────────

function applyMark(mark: CmsDocMark, child: ReactNode, key: number): ReactNode {
  const attrs = mark.attrs ?? {};
  switch (mark.type) {
    case "bold":
      return <strong key={key}>{child}</strong>;
    case "italic":
      return <em key={key}>{child}</em>;
    case "underline":
      return <u key={key} className="underline-offset-4">{child}</u>;
    case "strike":
      return <s key={key}>{child}</s>;
    case "code":
      return (
        <code key={key} className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[0.85em]">
          {child}
        </code>
      );
    case "subscript":
      return <sub key={key}>{child}</sub>;
    case "superscript":
      return <sup key={key}>{child}</sup>;
    case "link": {
      const href = safeHref(attrs.href);
      if (!href) return <Fragment key={key}>{child}</Fragment>;
      const newTab = attrs.target === "_blank";
      return (
        <a
          key={key}
          href={href}
          className="text-brand underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
          {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : /^https?:/.test(href) ? { rel: "noopener" } : {})}
        >
          {child}
        </a>
      );
    }
    case "textStyle": {
      const style: CSSProperties = {};
      if (HEX.test(str(attrs.color))) style.color = str(attrs.color);
      if (HEX.test(str(attrs.backgroundColor))) style.backgroundColor = str(attrs.backgroundColor);
      if (FONT_SIZES.has(str(attrs.fontSize))) style.fontSize = str(attrs.fontSize);
      if (FONT_FAMILIES.has(str(attrs.fontFamily))) style.fontFamily = str(attrs.fontFamily);
      return Object.keys(style).length ? (
        <span key={key} style={style}>
          {child}
        </span>
      ) : (
        <Fragment key={key}>{child}</Fragment>
      );
    }
    case "highlight": {
      const color = HEX.test(str(attrs.color)) ? str(attrs.color) : "#fff1a8";
      return (
        <mark key={key} className="rounded-sm px-0.5 text-inherit" style={{ backgroundColor: color }}>
          {child}
        </mark>
      );
    }
    default:
      return <Fragment key={key}>{child}</Fragment>;
  }
}

function inline(nodes: CmsDocNode[] | undefined): ReactNode[] {
  return (nodes ?? []).map((node, i) => {
    if (node.type === "hardBreak") return <br key={i} />;
    if (node.type !== "text" || !node.text) return null;
    // Links wrap the other marks so the whole styled run is clickable.
    const marks = [...(node.marks ?? [])].sort((a, b) => (a.type === "link" ? 1 : 0) - (b.type === "link" ? 1 : 0));
    return <Fragment key={i}>{marks.reduce<ReactNode>((child, mark, j) => applyMark(mark, child, j), node.text)}</Fragment>;
  });
}

function blockStyle(attrs: Record<string, unknown> | undefined): CSSProperties | undefined {
  const style: CSSProperties = {};
  if (ALIGNS.has(str(attrs?.textAlign))) style.textAlign = str(attrs?.textAlign) as CSSProperties["textAlign"];
  const indent = num(attrs?.indent, 0, 6, 0);
  if (indent) style.marginInlineStart = `${indent * 2}em`;
  return Object.keys(style).length ? style : undefined;
}

// ─── Blocks ──────────────────────────────────────────────────────────────────

const HEADING: Record<number, string> = {
  1: "pt-3 font-display text-3xl font-bold leading-snug text-ink",
  2: "pt-2 font-display text-2xl font-bold leading-snug text-ink",
  3: "pt-1 font-display text-xl font-bold leading-snug text-ink",
  4: "font-display text-lg font-bold leading-snug text-ink",
  5: "font-display text-base font-bold leading-snug text-ink",
  6: "font-display text-sm font-bold uppercase tracking-wide text-ink-muted",
};

type Variant = keyof typeof QUOTE_STYLE;

function Block({ node, variant, dropCap }: { node: CmsDocNode; variant: Variant; dropCap?: boolean }): ReactNode {
  const attrs = node.attrs ?? {};
  const children = node.content ?? [];
  switch (node.type) {
    case "paragraph":
      if (!children.length) return null;
      return (
        <p className={dropCap ? DROP_CAP : undefined} style={blockStyle(attrs)}>
          {inline(children)}
        </p>
      );
    case "heading": {
      const level = num(attrs.level, 1, 6, 2);
      // The page title is the only h1; a level-1 body heading is styled big but kept as h2.
      const Tag = (level === 1 ? "h2" : `h${level}`) as "h2";
      return (
        <Tag className={HEADING[level]} style={blockStyle(attrs)}>
          {inline(children)}
        </Tag>
      );
    }
    case "blockquote":
      return (
        <blockquote className="border-l-4 border-brand/60 py-1 pl-5 italic text-ink-muted [&>*+*]:mt-3">
          <Blocks nodes={children} variant={variant} />
        </blockquote>
      );
    case "pullQuote": {
      const cite = str(attrs.cite);
      const quote = (
        <figure className={`${QUOTE_STYLE[variant]} ${attrs.animated === true ? "viz-quote" : ""}`}>
          <blockquote>“{inline(children)}”</blockquote>
          {cite && <figcaption className="mt-2 font-sans text-sm font-normal text-ink-muted">— {cite}</figcaption>}
        </figure>
      );
      return attrs.animated === true ? <Entrance>{quote}</Entrance> : quote;
    }
    case "codeBlock":
      return (
        <pre className="overflow-x-auto rounded-md bg-ink p-4 font-mono text-sm leading-relaxed text-white" dir="ltr">
          <code>{children.map((c) => c.text ?? "").join("")}</code>
        </pre>
      );
    case "bulletList":
    case "orderedList": {
      const ordered = node.type === "orderedList";
      const Tag = ordered ? "ol" : "ul";
      const start = ordered ? num(attrs.start, 1, 100000, 1) : undefined;
      return (
        <Tag start={start !== 1 ? start : undefined} className={`space-y-2 pl-6 marker:text-brand ${ordered ? "list-decimal [&_ol]:list-[lower-alpha]" : "list-disc [&_ul]:list-[circle]"}`}>
          {children.map((item, i) => (
            <li key={i} className="[&>*+*]:mt-2 [&>ol]:mt-2 [&>ul]:mt-2">
              <Blocks nodes={item.content ?? []} variant={variant} />
            </li>
          ))}
        </Tag>
      );
    }
    case "horizontalRule":
      return <hr className="mx-auto w-16 border-ink/30" />;
    case "image":
      return <Figure attrs={attrs} />;
    case "embed":
      return <EmbedBlock attrs={attrs} />;
    case "dataBlock":
      return <DataBlock kind={attrs.kind} data={attrs.data} />;
    case "table": {
      const animated = attrs.animated === true;
      const table = (
        <div className="overflow-x-auto">
          <table className={`w-full border-collapse text-left text-[0.9em] leading-relaxed ${animated ? "viz-table" : ""}`}>
            <tbody>
              {children.map((row, r) => (
                <tr key={r} style={animated ? ({ "--i": Math.min(r, 15) } as CSSProperties) : undefined}>
                  {(row.content ?? []).map((cell, c) => {
                    const Cell = cell.type === "tableHeader" ? "th" : "td";
                    const colspan = num(cell.attrs?.colspan, 1, 50, 1);
                    const rowspan = num(cell.attrs?.rowspan, 1, 200, 1);
                    return (
                      <Cell
                        key={c}
                        colSpan={colspan > 1 ? colspan : undefined}
                        rowSpan={rowspan > 1 ? rowspan : undefined}
                        className={`border border-ink/15 px-3 py-2 align-top [&>*+*]:mt-2 ${Cell === "th" ? "bg-canvas font-bold text-ink" : ""}`}
                      >
                        <Blocks nodes={cell.content ?? []} variant={variant} />
                      </Cell>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      return animated ? <Entrance>{table}</Entrance> : table;
    }
    default:
      return null;
  }
}

function Blocks({ nodes, variant }: { nodes: CmsDocNode[]; variant: Variant }) {
  return (
    <>
      {nodes.map((node, i) => (
        <Block key={i} node={node} variant={variant} />
      ))}
    </>
  );
}

function Figure({ attrs }: { attrs: Record<string, unknown> }) {
  // Library images get their address from the server; other images must be https.
  const src = (attrs.mediaId ? webSrc(attrs.src) : httpsSrc(attrs.src)) ?? (str(attrs.src).startsWith("/") && !str(attrs.src).startsWith("//") ? str(attrs.src) : null);
  if (!src) return null;
  const align = str(attrs.align);
  const width = num(attrs.width, 10, 100, 100);
  const caption = str(attrs.caption);
  const credit = str(attrs.credit);
  const w = typeof attrs.imageWidth === "number" ? attrs.imageWidth : undefined;
  const h = typeof attrs.imageHeight === "number" ? attrs.imageHeight : undefined;
  const placement =
    align === "left" ? "md:float-left md:mr-6 md:mb-3" : align === "right" ? "md:float-right md:ml-6 md:mb-3" : "clear-both mx-auto";
  return (
    <figure className={`w-full ${placement} md:w-(--fig-w)`} style={{ "--fig-w": `${width}%` } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- media library and external images of any size */}
      <img src={src} alt={str(attrs.alt)} width={w} height={h} loading="lazy" decoding="async" className="h-auto w-full bg-canvas" />
      {(caption || credit) && (
        <figcaption className="mt-2 text-xs leading-relaxed text-ink-faint">
          {caption}
          {credit && <span className={caption ? "ml-1" : undefined}>ছবি: {credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}

function EmbedBlock({ attrs }: { attrs: Record<string, unknown> }) {
  const url = httpsSrc(attrs.url);
  if (!url) return null;
  const provider = str(attrs.provider);
  const src = httpsSrc(attrs.src);
  const ratio = typeof attrs.ratio === "number" && attrs.ratio > 0 ? attrs.ratio : null;
  const caption = str(attrs.caption);

  let media: ReactNode;
  if (provider === "video" && src) {
    media = <video src={src} controls preload="metadata" playsInline className="w-full bg-black" />;
  } else if (src && FRAME_ORIGINS.some((origin) => src.startsWith(origin))) {
    media = (
      <div
        className="relative mx-auto w-full overflow-hidden bg-canvas"
        style={ratio ? { aspectRatio: String(ratio), maxWidth: ratio < 1 ? 340 : undefined } : { height: 560, maxWidth: 560 }}
      >
        <iframe
          src={src}
          title={caption || "এমবেড"}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );
  } else {
    media = (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-md border border-ink/15 p-4 text-brand underline-offset-4 hover:underline">
        <span className="block text-sm font-semibold">{new URL(url).hostname.replace(/^www\./, "")}</span>
        <span className="block truncate text-xs text-ink-faint">{url}</span>
      </a>
    );
  }
  return (
    <figure className="clear-both">
      {media}
      {caption && <figcaption className="mt-2 text-xs text-ink-faint">{caption}</figcaption>}
    </figure>
  );
}

/**
 * The whole body. `quote` (the item's separate pull-quote field) still goes
 * after the second paragraph; `journal` adds the opinion pages' drop cap.
 */
export function RichDocBody({ doc, quote, variant = "news" }: { doc: CmsDoc; quote?: string; variant?: Variant }) {
  // Position of each top-level paragraph that has text (1-based; 0 for other blocks).
  const positions: number[] = [];
  let count = 0;
  for (const node of doc.content) positions.push(node.type === "paragraph" && node.content?.length ? ++count : 0);
  return (
    <>
      {doc.content.map((node, i) => {
        const position = positions[i] ?? 0;
        return (
          <Fragment key={i}>
            <Block node={node} variant={variant} dropCap={variant === "journal" && position === 1} />
            {quote && position === 2 && <blockquote className={QUOTE_STYLE[variant]}>“{quote}”</blockquote>}
          </Fragment>
        );
      })}
      {/* Floated images never hang below the article. */}
      <div className="clear-both" aria-hidden="true" />
    </>
  );
}
