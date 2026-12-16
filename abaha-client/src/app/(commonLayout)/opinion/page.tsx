import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomSections } from "@/components/cms/CustomSections";
import { OpinionPage, type OpinionPageData } from "@/components/opinion/OpinionPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { getAuthors, getContent, getPage } from "@/lib/cms";
import { sectionItems, toAuthor, toHouseEditorial, toOpinion, toVideoOpinion } from "@/lib/cms-map";
import { opinionTabs } from "@/data/opinion";
import { assertPageVisible, pageMetadata, pageTabs } from "@/lib/page-meta";
import { firstParam } from "@/utils/params";

const FALLBACK = {
  title: "সম্পাদকীয়",
  description: "যুক্তি, ভিন্নমত আর দায়িত্বশীল আলোচনার জায়গা — আবহের সম্পাদকীয়, মতামত, কলাম ও ভিডিও মতামত।",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("opinion", FALLBACK);
}

async function OpinionListing({ searchParams }: Pick<PageProps<"/opinion">, "searchParams">) {
  const activeId = firstParam((await searchParams).tab);
  const sitePage = await assertPageVisible("opinion");
  const [result, authors] = await Promise.all([getPage("opinion", { tab: activeId }), getAuthors()]);

  // Only CMS content is shown: when the API can't be reached the sections are empty.
  const s = result.ok ? result.data.sections : {};
  const hero = sectionItems(s, "hero")[0];
  // The editorial is printed in full on this page; listing cards carry no body text.
  const editorialCard = sectionItems(s, "editorial")[0];
  const editorial = editorialCard ? await getContent(editorialCard.slug, ["OPINION"]) : null;
  const tabs = pageTabs(sitePage);
  const data: OpinionPageData = {
    tabs: tabs?.length ? tabs : opinionTabs,
    hero: hero && toOpinion(hero),
    special: sectionItems(s, "special").map(toOpinion),
    popular: sectionItems(s, "popular").map(toOpinion),
    recent: sectionItems(s, "recent").map(toOpinion),
    editorial: editorial?.ok ? toHouseEditorial(editorial.data.item) : editorialCard && toHouseEditorial(editorialCard),
    columnists: authors.ok ? authors.data.filter((a) => a.column).map((a) => ({ ...toAuthor(a), latestTitle: a.latest?.title })) : [],
    videos: sectionItems(s, "video-opinions").map(toVideoOpinion),
  };
  return (
    <>
      <OpinionPage activeId={activeId} data={data} />
      <CustomSections page={result.ok ? result.data : null} />
    </>
  );
}

export default function OpinionRoute({ searchParams }: PageProps<"/opinion">) {
  return (
    <Suspense fallback={<PageSkeleton label="সম্পাদকীয় লোড হচ্ছে…" tone="paper" />}>
      <OpinionListing searchParams={searchParams} />
    </Suspense>
  );
}
