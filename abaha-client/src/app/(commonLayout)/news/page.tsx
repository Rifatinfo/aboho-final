import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CustomSections } from "@/components/cms/CustomSections";
import { NewsCategory, type NewsData } from "@/components/news/NewsCategory";
import { getPage } from "@/lib/cms";
import { sectionItems, toArticle } from "@/lib/cms-map";
import { assertPageVisible, pageMetadata, pageTabs } from "@/lib/page-meta";
import { firstParam } from "@/utils/params";

const FALLBACK = {
  title: "খবর",
  description: "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও সংবাদ — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("news", FALLBACK);
}

/** /news, /news?tab=…, /news?topic=<category> and /news?q=… are each composed by the CMS. */
async function NewsListing({ searchParams }: Pick<PageProps<"/news">, "searchParams">) {
  const params = await searchParams;
  const tab = firstParam(params.tab);
  const topic = firstParam(params.topic);
  const q = firstParam(params.q)?.trim();

  const sitePage = await assertPageVisible("news");
  const result = await getPage("news", { tab, topic, q });
  if (!result.ok && result.status === 404) notFound();

  // Only what the CMS composed. If it can't be reached, the page shows its empty state (never sample articles).
  const s = result.ok ? result.data.sections : {};
  const tabs = pageTabs(sitePage) ?? [];
  const data: NewsData = {
    tabs: tabs.length ? tabs : [{ id: "all", label: "সব খবর" }],
    title: sitePage?.title ?? FALLBACK.title,
    description: sitePage?.description ?? FALLBACK.description,
    topicLabel: result.ok && result.data.route.kind === "TOPIC" ? result.data.route.label : undefined,
    lead: sectionItems(s, "lead").map(toArticle)[0],
    side: sectionItems(s, "side").map(toArticle),
    grid: sectionItems(s, "grid").map(toArticle),
    latest: sectionItems(s, "latest").map(toArticle),
    mostRead: sectionItems(s, "most-read").map(toArticle),
  };

  return (
    <>
      <NewsCategory data={data} />
      <CustomSections page={result.ok ? result.data : null} />
    </>
  );
}

export default function NewsPage({ searchParams }: PageProps<"/news">) {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[70vh] max-w-[1105px] px-5 py-8 text-ink-muted" role="status">খবর লোড হচ্ছে…</div>}>
      <NewsListing searchParams={searchParams} />
    </Suspense>
  );
}
