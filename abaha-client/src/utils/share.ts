/**
 * Uses the native share sheet when available, otherwise copies the link.
 * `path` shares a specific page (e.g. a photocard's detail page); without it the current page is shared.
 */
export async function shareOrCopy(title: string, path?: string): Promise<'shared' | 'copied' | 'failed'> {
  const url = path ? new URL(path, window.location.origin).href : window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
