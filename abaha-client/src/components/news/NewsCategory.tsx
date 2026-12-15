"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { articles, newsTabs } from "@/data/articles";
import { filterByTab, getMostRead } from "@/utils/article";
import { Breadcrumb } from "./Breadcrumb";
import { toBengaliDigits } from "@/utils/bengali";
import { NewsTabs } from "./NewsTabs";
import { LeadStory } from "./LeadStory";
import { SideStoryList } from "./SideStoryList";
import { StoryGrid } from "./StoryGrid";
import { ColumnHeading } from "./ColumnHeading";
import { LatestList } from "./LatestList";
import { MostReadList } from "./MostReadList";
import { TopicPills } from "./TopicPills";
import type { Article, NewsTab } from "@/types/article";

/** The composed /news route from the CMS (sections already filled for the tab/topic/search). */
export interface NewsData {
  tabs: NewsTab[];
  title: string;
  description: string;
  /** Label of the category when the route is a topic route. */
  topicLabel?: string;
  lead?: Article;
  side: Article[];
  grid: Article[];
  latest: Article[];
  mostRead: Article[];
}

export function NewsCategory({ data }: { data?: NewsData }) {
 const router = useRouter();
  const params = useSearchParams();
  const tabs = data?.tabs ?? newsTabs;

  const activeTab =
    tabs.find((t) => t.id === params.get("tab")) ?? tabs[0];

  const topic = params.get("topic");
  const query = params.get("q")?.trim() ?? "";
  // Without CMS data, filter the shipped articles in the browser (the original behaviour).
  const items = data
    ? [data.lead, ...data.side, ...data.grid, ...data.latest].filter((a): a is Article => Boolean(a))
    : filterByTab(articles, activeTab).filter((article) =>
        (!topic || article.category === topic) &&
        (!query || `${article.title} ${article.deck} ${article.category}`.toLocaleLowerCase("bn").includes(query.toLocaleLowerCase("bn")))
      );

  const [lead, ...rest] = items;
  const side = data ? data.side : rest.slice(0, 3);
  const grid = data ? data.grid : rest.slice(3, 11);
  const latest = data ? data.latest : rest.slice(11);

  const mostRead = data ? data.mostRead : getMostRead(articles, 5);

  const changeTab = (id: string) => {
    const query = new URLSearchParams(params.toString());

    if (id === "all") {
      query.delete("tab");
    } else {
      query.set("tab", id);
    }

    const queryString = query.toString();

    router.push(queryString ? `/news?${queryString}` : "/news", { scroll: false });
  };
 
  return (
    <div className="w-full bg-white">
      <div className="mx-auto max-w-[1105px] px-5 pb-16 pt-8">
        <Breadcrumb items={[{ label: 'প্রচ্ছদ', to: '/' }, { label: 'খবর' }]} />

        <div className="mt-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="flex items-center gap-2 font-display text-4xl font-extrabold text-brand">
              <span aria-hidden="true" className="text-base">▶</span>{data?.title ?? "খবর"}
            </h1>
            <p className="mt-2 text-ink-muted">
              {data?.description ?? "মাঠ থেকে তুলে আনা প্রতিবেদন, গভীর ফিচার আর সংক্ষিপ্ত ভিডিও সংবাদ — দিনের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।"}
            </p>
          </div>
          <span className="shrink-0 text-sm text-ink-muted">{toBengaliDigits(items.length)}টি লেখা</span>
        </div>

        <div className="mt-6">
          <NewsTabs tabs={tabs} activeId={activeTab.id} onChange={changeTab} />
        </div>

        {(topic || query) && (
          <div className="mt-4 flex items-center justify-between gap-4 text-sm text-ink-muted">
            <p>{topic ? `বিষয়: ${data?.topicLabel ?? topic}` : `খুঁজছেন: ${query}`}</p>
            <Link href="/news" className="text-brand hover:underline">সব খবর দেখুন</Link>
          </div>
        )}

        {!lead ? (
          <p className="py-20 text-center text-ink-muted">এই বিভাগে এখনো কোনো লেখা প্রকাশিত হয়নি।</p>
        ) : (
          <>
            <section className="mt-8 grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:gap-10">
              <LeadStory article={lead} />
              {side.length > 0 && <SideStoryList articles={side} />}
            </section>

            {grid.length > 0 && (
              <section aria-label="আরও খবর" className="mt-10">
                <StoryGrid articles={grid} />
              </section>
            )}

            <div className="mt-12 grid gap-12 border-t border-line pt-10 lg:grid-cols-[1fr_300px]">
              <section>
                <ColumnHeading>সর্বশেষ</ColumnHeading>
                <LatestList key={activeTab.id} articles={latest} />
              </section>
              <aside className="space-y-10">
                <MostReadList articles={mostRead} />
                <TopicPills />
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
