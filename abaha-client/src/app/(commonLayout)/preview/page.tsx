import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ChapterDetail } from "@/components/chapter/ChapterDetail";
import { FactCheckDetail } from "@/components/factcheck/FactCheckDetail";
import { HeroSection } from "@/components/home/HeroSection";
import { NewsDetail } from "@/components/news/NewsDetail";
import { OpinionArticle } from "@/components/opinion/OpinionArticle";
import { PhotoCardDetail } from "@/components/photo/PhotoCardDetail";
import { PhotoStoryDetail } from "@/components/photo/PhotoStoryDetail";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { VideoDetail } from "@/components/video/VideoDetail";
import { getPreview } from "@/lib/cms";
import { photoEntryFromCms, toArticle, toChapter, toFactEntry, toOpinion, toVideo, toVideoOpinion } from "@/lib/cms-map";
import type { CmsDetail } from "@/types/cms";
import { todayInDhaka } from "@/utils/chapter";
import { videoOpinionAsVideo } from "@/utils/opinion";
import { firstParam } from "@/utils/params";

export const metadata: Metadata = { title: "প্রিভিউ", robots: { index: false, follow: false } };

const crumbs = [{ label: "প্রচ্ছদ", to: "/" }, { label: "প্রিভিউ" }];

/** The unsaved item, rendered by the same component its real page uses. */
function PreviewBody({ item }: { item: CmsDetail }) {
  const none = { title: "", videos: [] };
  switch (item.type) {
    case "ARTICLE":
      return <NewsDetail article={toArticle(item)} related={[]} mostRead={[]} />;
    case "VIDEO":
      return <VideoDetail video={toVideo(item)} crumbs={crumbs} categoryHref="/video" upNext={[]} more={none} popular={[]} />;
    case "VIDEO_OPINION":
      return (
        <VideoDetail
          video={{ ...videoOpinionAsVideo(toVideoOpinion(item)), youtubeId: item.youtubeId ?? undefined }}
          crumbs={crumbs}
          categoryHref="/opinion?tab=video"
          upNext={[]}
          more={none}
          popular={[]}
        />
      );
    case "OPINION": {
      const opinion = toOpinion(item);
      return (
        <OpinionArticle
          crumbs={crumbs}
          kicker={opinion.author?.column ?? "মতামত"}
          title={opinion.title}
          excerpt={opinion.excerpt}
          author={opinion.author ?? { id: "", name: "লেখক বাছাই করা হয়নি", designation: "" }}
          date={opinion.date}
          readMinutes={opinion.readMinutes}
          image={opinion.image}
          body={opinion.body}
          blocks={opinion.blocks}
          quote={opinion.quote}
          audio={opinion.audio}
          interactive={opinion.interactive}
        />
      );
    }
    case "PHOTO_STORY":
    case "PHOTO_CARD":
    case "PHOTO_COMMENT": {
      const { entry, author } = photoEntryFromCms(item);
      if (entry.kind === "story") return <PhotoStoryDetail story={entry.story} source={entry.source} crumbs={crumbs} pool={[]} />;
      if (entry.kind === "card") return <PhotoCardDetail card={entry.card} crumbs={crumbs} pool={[]} />;
      const { opinion } = entry;
      return (
        <OpinionArticle
          crumbs={crumbs}
          kicker="ছবি · মন্তব্য"
          title={opinion.title}
          excerpt={opinion.summary}
          author={author!}
          date={opinion.date}
          readMinutes={opinion.readMinutes}
          image={opinion.image}
          body={opinion.body}
          blocks={item.body}
          interactive={item.interactive}
        />
      );
    }
    case "CHAPTER":
      return (
        <ChapterDetail
          chapter={toChapter(item)}
          today={todayInDhaka()}
          related={{ chapters: [], articles: [], photoStories: [], videos: [], videoOpinions: [], reports: [] }}
        />
      );
    case "BANNER":
      return <HeroSection stories={[{ category: item.kicker, title: item.title, deck: item.excerpt ?? "", image: item.image?.url ?? "" }]} />;
    default: {
      const entry = toFactEntry(item);
      return entry ? <FactCheckDetail entry={entry} crumbs={crumbs} extras={{ blocks: item.body, interactive: item.interactive, latest: [], related: [] }} /> : null;
    }
  }
}

async function Preview({ searchParams }: Pick<PageProps<"/preview">, "searchParams">) {
  await connection();
  const result = await getPreview(firstParam((await searchParams).token) ?? "");
  if (!result.ok) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">প্রিভিউটির মেয়াদ শেষ</h1>
        <p className="mt-3 text-ink-muted">অ্যাডমিন প্যানেল থেকে আবার প্রিভিউ খুলুন।</p>
      </div>
    );
  }
  return <PreviewBody item={result.data} />;
}

/** /preview?token=…: opened from the admin editor, valid for 30 minutes. */
export default function PreviewRoute({ searchParams }: PageProps<"/preview">) {
  return (
    <Suspense fallback={<PageSkeleton label="প্রিভিউ লোড হচ্ছে…" />}>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}
