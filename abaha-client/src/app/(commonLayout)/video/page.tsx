import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CustomSections } from "@/components/cms/CustomSections";
import { VideoPage, type VideoPageData } from "@/components/video/VideoPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { videoTabs } from "@/data/videos";
import { getPage } from "@/lib/cms";
import { sectionItems, toVideo } from "@/lib/cms-map";
import { assertPageVisible, pageMetadata } from "@/lib/page-meta";
import type { VideoCategory, VideoTab } from "@/types/video";
import { firstParam } from "@/utils/params";

const FALLBACK = {
  title: "ভিডিও",
  description: "গল্প বলার নতুন ভাষা — ভিডিও ফিচার, এক্সপ্লেইনার, মাইক্রো ডকু, কথন আর সাক্ষাৎকার, এক জায়গায়।",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("video", FALLBACK);
}

const SHELVES = ["feature", "filler", "kothon", "explainer", "microdoc", "story", "interview"];

async function VideoListing({ searchParams }: Pick<PageProps<"/video">, "searchParams">) {
  const { cat } = await searchParams;
  const activeId = firstParam(cat);
  const sitePage = await assertPageVisible("video");
  const result = await getPage("video", { tab: activeId });
  if (!result.ok && result.status === 404) notFound();

  // Only CMS content is shown: when the API can't be reached the lists are empty.
  const s = result.ok ? result.data.sections : {};
  const items = (key: string) => sectionItems(s, key).map(toVideo);
  // Tab labels come from the CMS routes; the one-line blurbs ship with the site.
  const tabs: VideoTab[] = sitePage
    ? sitePage.tabs.map((t) =>
        t.kind === "ROOT"
          ? { id: "all", label: t.label }
          : { id: t.key, label: t.label, category: t.label as VideoCategory, blurb: videoTabs.find((v) => v.id === t.key)?.blurb },
      )
    : videoTabs;
  const data: VideoPageData = {
    tabs: tabs.length ? tabs : videoTabs,
    total: new Set(Object.values(s).flatMap((sec) => sec.items.map((i) => i.id))).size,
    featured: items("featured")[0],
    side: items("hero-side"),
    trending: items("trending"),
    shelves: Object.fromEntries(SHELVES.map((id) => [id, items(`shelf-${id}`)])),
    popular: items("popular"),
    fresh: items("fresh"),
    categoryAll: items("category-all"),
  };

  return (
    <>
      <VideoPage activeId={activeId} data={data} />
      <CustomSections page={result.ok ? result.data : null} />
    </>
  );
}

export default function VideoRoute({ searchParams }: PageProps<"/video">) {
  return (
    <Suspense fallback={<PageSkeleton label="ভিডিও লোড হচ্ছে…" tone="brand" />}>
      <VideoListing searchParams={searchParams} />
    </Suspense>
  );
}
