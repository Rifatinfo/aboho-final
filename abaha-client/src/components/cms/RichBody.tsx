import { Fragment, type ReactNode } from "react";
import type { CmsBlock, CmsBody, CmsDocNode } from "@/types/cms";
import { RichDocBody } from "./RichDoc";

/** True when a body has anything to show (otherwise pages fall back to plain paragraphs). */
export function hasRichBody(body: CmsBody | null | undefined): body is CmsBody {
  if (!body) return false;
  if (Array.isArray(body)) return body.length > 0;
  const has = (nodes: CmsDocNode[]): boolean =>
    nodes.some((n) => (n.type === "text" ? Boolean(n.text?.trim()) : ["image", "embed", "table", "horizontalRule", "dataBlock"].includes(n.type) || has(n.content ?? [])));
  return body.type === "doc" && Array.isArray(body.content) && has(body.content);
}

/**
 * Inline formatting from the CMS editor: **bold**, *italic* and [label](url).
 * Parsed into React elements (never injected as HTML), so stored text can't
 * add markup or scripts to the page.
 */
export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]*)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    if (match[1]) out.push(<strong key={key++}>{match[1]}</strong>);
    else if (match[2]) out.push(<em key={key++}>{match[2]}</em>);
    else if (match[3] && match[4]) {
      const external = match[4].startsWith("http");
      out.push(
        <a key={key++} href={match[4]} className="text-brand underline decoration-brand/40 underline-offset-4 hover:decoration-brand" {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
          {match[3]}
        </a>,
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const YT = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

/**
 * The CMS rich body, in the same type styles the article pages use for their
 * paragraphs. `quote` (the item's pull quote) is shown after the second
 * paragraph, as before. The parent sets the font size, line-height and spacing.
 */
const QUOTE_STYLE = {
  news: "border-l-4 border-brand py-1 pl-5 font-display text-xl font-semibold leading-snug text-brand md:text-2xl",
  journal: "border-y-2 border-ink py-6 text-center font-display text-2xl font-bold leading-snug text-ink md:text-[28px]",
};
const DROP_CAP =
  "first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:font-black first-letter:leading-[0.9] first-letter:text-brand";

export function RichBody({ blocks, quote, variant = "news" }: { blocks: CmsBody; quote?: string; /** journal = the opinion pages (drop cap, centred quote). */ variant?: "news" | "journal" }) {
  if (!Array.isArray(blocks)) return <RichDocBody doc={blocks} quote={quote} variant={variant} />;
  return <LegacyBody blocks={blocks} quote={quote} variant={variant} />;
}

/** Bodies saved before the rich text editor: a flat list of typed blocks. */
function LegacyBody({ blocks, quote, variant }: { blocks: CmsBlock[]; quote?: string; variant: "news" | "journal" }) {
  const paragraphs = blocks.filter((b) => b.type === "paragraph");
  return (
    <>
      {blocks.map((block) => {
        switch (block.type) {
          case "paragraph": {
            const position = paragraphs.indexOf(block) + 1;
            return (
              <Fragment key={block.id}>
                <p className={variant === "journal" && position === 1 ? DROP_CAP : undefined}>{renderInline(block.text)}</p>
                {quote && position === 2 && (
                  <blockquote className={QUOTE_STYLE[variant]}>“{quote}”</blockquote>
                )}
              </Fragment>
            );
          }
          case "heading":
            return block.level === 2 ? (
              <h2 key={block.id} className="pt-2 font-display text-2xl font-bold leading-snug text-ink">
                {block.text}
              </h2>
            ) : (
              <h3 key={block.id} className="pt-1 font-display text-xl font-bold leading-snug text-ink">
                {block.text}
              </h3>
            );
          case "quote":
            return (
              <figure key={block.id} className="border-l-4 border-brand py-1 pl-5">
                <blockquote className="font-display text-xl font-semibold leading-snug text-brand md:text-2xl">“{renderInline(block.text)}”</blockquote>
                {block.cite && <figcaption className="mt-2 text-sm text-ink-muted">— {block.cite}</figcaption>}
              </figure>
            );
          case "list": {
            const Tag = block.ordered ? "ol" : "ul";
            return (
              <Tag key={block.id} className={`space-y-2 pl-6 ${block.ordered ? "list-decimal" : "list-disc"} marker:text-brand`}>
                {block.items.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </Tag>
            );
          }
          case "image":
            return block.image ? (
              <figure key={block.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.image.url} alt={block.alt || block.image.alt || ""} loading="lazy" className="w-full bg-canvas object-cover" />
                {(block.caption || block.image.caption) && <figcaption className="mt-2 text-xs text-ink-faint">{block.caption || block.image.caption}</figcaption>}
              </figure>
            ) : null;
          case "embed": {
            const id = YT.exec(block.url)?.[1];
            return (
              <figure key={block.id}>
                {id ? (
                  <div className="aspect-video w-full overflow-hidden bg-black">
                    <iframe
                      src={`https://www.youtube.com/embed/${id}?rel=0`}
                      title={block.caption || "ভিডিও"}
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                      className="h-full w-full"
                    />
                  </div>
                ) : (
                  <a href={block.url} target="_blank" rel="noopener noreferrer" className="text-brand underline underline-offset-4">
                    {block.caption || block.url}
                  </a>
                )}
                {id && block.caption && <figcaption className="mt-2 text-xs text-ink-faint">{block.caption}</figcaption>}
              </figure>
            );
          }
          case "divider":
            return <hr key={block.id} className="mx-auto w-16 border-ink/30" />;
          default:
            return null;
        }
      })}
    </>
  );
}
