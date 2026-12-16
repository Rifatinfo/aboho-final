import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomSections } from "@/components/cms/CustomSections";
import { FactCheckPage, type FactCheckPageData } from "@/components/factcheck/FactCheckPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { getPage } from "@/lib/cms";
import { sectionItems, toAnalysis, toCaseStudy, toFactCheck, toInvestigation, toInvestigativeReport, toMediaReport } from "@/lib/cms-map";
import { factTabs } from "@/data/factcheck";
import { assertPageVisible, pageMetadata, pageTabs } from "@/lib/page-meta";
import { firstParam } from "@/utils/params";

const FALLBACK = {
  title: "ফ্যাক্ট বিশ্লেষণ",
  description: "দাবি যাচাই, প্রমাণ উপস্থাপন, সূত্র উন্মুক্ত — আবহের ফ্যাক্ট চেক, মিডিয়া ওয়াচ, বিশ্লেষণ ও কেইস স্টাডি।",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("fact-check", FALLBACK);
}

async function FactCheckListing({ searchParams }: Pick<PageProps<"/fact-check">, "searchParams">) {
  const activeId = firstParam((await searchParams).tab);
  const sitePage = await assertPageVisible("fact-check");
  const result = await getPage("fact-check", { tab: activeId });

  // Only CMS content is shown: when the API can't be reached the sections are empty.
  const s = result.ok ? result.data.sections : {};
  const investigation = sectionItems(s, "investigation")[0];
  const analysis = sectionItems(s, "analysis")[0];
  const tabs = pageTabs(sitePage);
  const data: FactCheckPageData = {
    tabs: tabs?.length ? tabs : factTabs,
    investigation: investigation && toInvestigation(investigation),
    checks: sectionItems(s, "fact-checks").map(toFactCheck),
    mediaReports: sectionItems(s, "media-reports").map(toMediaReport),
    analysis: analysis ? toAnalysis(analysis) : null,
    cases: sectionItems(s, "case-studies").map(toCaseStudy),
    reports: sectionItems(s, "investigative-reports").map(toInvestigativeReport),
  };
  return (
    <>
      <FactCheckPage activeId={activeId} data={data} />
      <CustomSections page={result.ok ? result.data : null} />
    </>
  );
}

export default function FactCheckRoute({ searchParams }: PageProps<"/fact-check">) {
  return (
    <Suspense fallback={<PageSkeleton label="ফ্যাক্ট বিশ্লেষণ লোড হচ্ছে…" />}>
      <FactCheckListing searchParams={searchParams} />
    </Suspense>
  );
}
