import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CustomSections } from "@/components/cms/CustomSections";
import { PhotoPage, type PhotoPageData } from "@/components/photo/PhotoPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { getPage } from "@/lib/cms";
import { sectionItems, toArchivePhoto, toPhotoCard, toPhotoOpinion, toPhotoStory } from "@/lib/cms-map";
import { photoTabs } from "@/data/photos";
import { assertPageVisible, pageMetadata, pageTabs } from "@/lib/page-meta";
import { firstParam } from "@/utils/params";

const FALLBACK = {
  title: "ছবি",
  description: "ছবিতে দেখা গল্প — ফটোস্টোরি, দিনের সেরা ছবি, ফটোকার্ড আর আলোকচিত্র নিয়ে মন্তব্য।",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("photo", FALLBACK);
}

async function PhotoListing({ searchParams }: Pick<PageProps<"/photo">, "searchParams">) {
  const { tab, page } = await searchParams;
  const activeId = firstParam(tab);
  const sitePage = await assertPageVisible("photo");
  const result = await getPage("photo", { tab: activeId });
  if (!result.ok && result.status === 404) notFound();

  // Only CMS content is shown: when the API can't be reached the sections are empty.
  const s = result.ok ? result.data.sections : {};
  const tabs = pageTabs(sitePage);
  const data: PhotoPageData = {
    tabs: tabs?.length ? tabs : photoTabs,
    hero: sectionItems(s, "hero").map(toPhotoStory)[0],
    stories: sectionItems(s, "stories").map(toPhotoStory),
    photoOfTheDay: sectionItems(s, "photo-of-day").map(toPhotoStory)[0],
    weekly: sectionItems(s, "weekly-best").map(toPhotoStory),
    special: sectionItems(s, "special-story").map(toPhotoStory)[0],
    archive: sectionItems(s, "archive").map(toArchivePhoto),
    cards: sectionItems(s, "cards").map(toPhotoCard),
    comments: sectionItems(s, "comments").map(toPhotoOpinion),
  };

  return (
    <>
      <PhotoPage activeId={activeId} page={Number(firstParam(page)) || 1} data={data} />
      <CustomSections page={result.ok ? result.data : null} />
    </>
  );
}

export default function PhotoRoute({ searchParams }: PageProps<"/photo">) {
  return (
    <Suspense fallback={<PageSkeleton label="ছবি লোড হচ্ছে…" />}>
      <PhotoListing searchParams={searchParams} />
    </Suspense>
  );
}
