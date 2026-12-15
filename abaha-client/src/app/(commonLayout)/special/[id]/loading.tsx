import { PageSkeleton } from "@/components/shared/PageSkeleton";

/** Lets the page regenerate after a CMS change, and new items open without a rebuild. */
export default function Loading() {
  return <PageSkeleton label="চ্যাপ্টার লোড হচ্ছে…" />;
}
