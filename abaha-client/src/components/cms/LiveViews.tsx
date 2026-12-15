"use client";

import { useLiveViews } from "@/lib/live-views";
import { formatViews } from "@/utils/videos";

/** A view count that updates to the live total once the page view is reported. */
export function LiveViews({ slug, initial }: { slug: string; initial: number }) {
  return <>{formatViews(useLiveViews(slug, initial))}</>;
}
