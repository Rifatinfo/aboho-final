/**
 * Cleans HTML pasted from Word, Google Docs and web pages before the editor
 * reads it: inline styles, classes and Office markup are removed, while the
 * meaning they carried (bold, italic, underline, strikethrough) is kept as
 * plain tags. Only the formatting the editor supports survives.
 */
const KEEP_ATTRS: Record<string, string[]> = {
  a: ["href"],
  img: ["src", "alt"],
  td: ["colspan", "rowspan"],
  th: ["colspan", "rowspan"],
  ol: ["start"],
  // Animated blocks and embeds copied inside the editor.
  div: ["data-type", "data-visual", "data-url"],
};

const DROP_TAGS = ["style", "script", "meta", "link", "title", "xml", "head", "iframe", "object", "embed", "form", "input", "button", "svg"];

function wrap(el: Element, tag: string) {
  const wrapper = el.ownerDocument.createElement(tag);
  while (el.firstChild) wrapper.appendChild(el.firstChild);
  el.appendChild(wrapper);
}

export function cleanPastedHtml(html: string): string {
  if (typeof DOMParser === "undefined") return html;
  const cleaned = html
    .replace(/<!--\[if[\s\S]*?endif\]-->/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?(o|w|m|v|st1):[^>]*>/gi, "");
  const doc = new DOMParser().parseFromString(cleaned, "text/html");

  DROP_TAGS.forEach((tag) => doc.querySelectorAll(tag).forEach((el) => el.remove()));

  // Google Docs wraps the whole selection in <b style="font-weight:normal" id="docs-internal-guid-…">.
  doc.querySelectorAll("b[id^='docs-internal-guid']").forEach((el) => {
    el.replaceWith(...Array.from(el.childNodes));
  });

  doc.body.querySelectorAll("*").forEach((el) => {
    const style = (el.getAttribute("style") ?? "").toLowerCase();
    if (style && el.tagName === "SPAN") {
      if (/font-weight:\s*(bold|[6-9]00)/.test(style)) wrap(el, "strong");
      if (/font-style:\s*italic/.test(style)) wrap(el, "em");
      if (/text-decoration[^;]*underline/.test(style)) wrap(el, "u");
      if (/text-decoration[^;]*line-through/.test(style)) wrap(el, "s");
      if (/vertical-align:\s*super/.test(style)) wrap(el, "sup");
      if (/vertical-align:\s*sub/.test(style)) wrap(el, "sub");
    }
    const keep = KEEP_ATTRS[el.tagName.toLowerCase()] ?? [];
    for (const attr of Array.from(el.attributes)) if (!keep.includes(attr.name)) el.removeAttribute(attr.name);
  });

  // Word marks empty spacer paragraphs with &nbsp;; drop them.
  doc.body.querySelectorAll("p").forEach((p) => {
    if (!p.textContent?.replace(/ /g, "").trim() && !p.querySelector("img")) p.remove();
  });

  return doc.body.innerHTML;
}
