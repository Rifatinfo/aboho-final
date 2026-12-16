import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ChaptersPage, type ChaptersPageData } from "@/components/chapter/ChaptersPage";
import { CustomSections } from "@/components/cms/CustomSections";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { getPage } from "@/lib/cms";
import { sectionItems, toChapter } from "@/lib/cms-map";
import { assertPageVisible, pageMetadata } from "@/lib/page-meta";
import { todayInDhaka } from "@/utils/chapter";

const FALLBACK = {
  title: "বিশেষ চ্যাপ্টার",
  description: "জাতীয় ও আন্তর্জাতিক দিবস, উৎসব, ক্যাম্পেইন আর ঐতিহাসিক আয়োজন — আবহের বিশেষ চ্যাপ্টার।",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("special", FALLBACK);
}

/** Which chapters are ongoing/upcoming depends on today's date, so this part renders per request. */
async function Chapters() {
  await connection();
  await assertPageVisible("special");
  const result = await getPage("special");
  // Only CMS content is shown: when the API can't be reached the sections are empty.
  const s = result.ok ? result.data.sections : {};
  const hero = sectionItems(s, "hero")[0];
  const data: ChaptersPageData = {
    hero: hero && toChapter(hero),
    mosaic: sectionItems(s, "popular").map(toChapter),
    chapters: sectionItems(s, "all-chapters").map(toChapter),
  };
  return (
    <>
      <ChaptersPage today={todayInDhaka()} data={data} />
      <CustomSections page={result.ok ? result.data : null} />
    </>
  );
}

export default function SpecialRoute() {
  return (
    <Suspense fallback={<PageSkeleton label="বিশেষ চ্যাপ্টার লোড হচ্ছে…" />}>
      <Chapters />
    </Suspense>
  );
}
