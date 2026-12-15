/**
 * URL slug that keeps Bangla (and any other script) readable: letters, marks
 * and digits are kept, everything else collapses to single hyphens.
 * "ইতিহাস-রাজনীতি" stays "ইতিহাস-রাজনীতি"; "Hello, World!" → "hello-world".
 */
export function slugify(input: string, maxLength = 160): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

/** A slug pattern accepted by the API (what slugify can produce). */
export const SLUG_PATTERN = /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u;

/**
 * Appends -2, -3, … until `exists` reports the slug as free. `exists` should
 * ignore the record being edited.
 */
export async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
  const root = slugify(base) || "item";
  if (!(await exists(root))) return root;
  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${root.slice(0, 150)}-${i}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${root.slice(0, 140)}-${Date.now().toString(36)}`;
}
