"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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

/** The /news listing. Shows only what the CMS composed for this tab/topic/search (no sample content). */
export function NewsCategory({ data }: { data: NewsData }) {
  const router = useRouter();
  const params = useSearchParams();
  const { tabs } = data;

  const activeTab =
    tabs.find((t) => t.id === params.get("tab")) ?? tabs[0];

  const topic = params.get("topic");
  const query = params.get("q")?.trim() ?? "";
  const items = [data.lead, ...data.side, ...data.grid, ...data.latest].filter((a): a is Article => Boolean(a));
  const { lead, side, grid, latest, mostRead } = data;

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
      {/* Section strip, as on article pages: প্রচ্ছদ । তথ্য (। the active tab or topic). */}
      <nav aria-label="বিভাগ" className="bg-brand text-white">
        <div className="mx-auto flex max-w-[1105px] flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-[15px]">
          <Link href="/" className="text-white/90 decoration-white/50 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline">
            প্রচ্ছদ
          </Link>
          <span aria-hidden="true" className="text-white/60">।</span>
          {topic || activeTab.id !== "all" ? (
            <>
              <Link href="/news" className="text-white/90 decoration-white/50 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline">
                {data.title}
              </Link>
              <span aria-hidden="true" className="text-white/60">।</span>
              <span aria-current="page" className="font-semibold">{topic ? (data.topicLabel ?? topic) : activeTab.label}</span>
            </>
          ) : (
            <span aria-current="page" className="font-semibold">{data.title}</span>
          )}
        </div>
      </nav>

      <div className="mx-auto max-w-[1105px] px-5 pb-16 pt-8">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="flex items-center gap-2 font-display text-4xl font-extrabold text-brand">
              <span aria-hidden="true" className="text-base">▶</span>{data.title}
            </h1>
            <p className="mt-2 text-ink-muted">
              {data.description}
            </p>
          </div>
          <span className="shrink-0 text-sm text-ink-muted">{toBengaliDigits(items.length)}টি লেখা</span>
        </div>

        <div className="mt-6">
          <NewsTabs tabs={tabs} activeId={activeTab.id} onChange={changeTab} />
        </div>

        {(topic || query) && (
          <div className="mt-4 flex items-center justify-between gap-4 text-sm text-ink-muted">
            <p>{topic ? `বিষয়: ${data.topicLabel ?? topic}` : `খুঁজছেন: ${query}`}</p>
            <Link href="/news" className="text-brand hover:underline">সব তথ্য দেখুন</Link>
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
              <section aria-label="আরও তথ্য" className="mt-10">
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
