import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ChapterDetail, type ChapterRelated } from "@/components/chapter/ChapterDetail";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { chapters, type Chapter } from "@/data/chapters";
import { getContent, listContent, staticParams } from "@/lib/cms";
import { toArticle, toChapter, toInvestigativeReport, toPhotoStory, toVideo, toVideoOpinion } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { CmsCard, CmsContentType, CmsSeo } from "@/types/cms";
import { todayInDhaka } from "@/utils/chapter";

export function generateStaticParams() {
  return staticParams(["CHAPTER"], chapters.map(({ id }) => id));
}

interface Loaded {
  chapter: Chapter;
  related?: ChapterRelated;
  seo: CmsSeo | null;
}

async function load(id: string): Promise<Loaded | null> {
  const result = await getContent(id, ["CHAPTER"]);
  if (result.ok) {
    const latest = async (type: CmsContentType, limit: number): Promise<CmsCard[]> => {
      const list = await listContent({ types: [type], limit });
      return list.ok ? list.data.items : [];
    };
    const [articles, photos, videos, talks, reports] = await Promise.all([
      latest("ARTICLE", 4),
      latest("PHOTO_STORY", 3),
      latest("VIDEO", 2),
      latest("VIDEO_OPINION", 3),
      latest("INVESTIGATIVE_REPORT", 3),
    ]);
    return {
      chapter: toChapter(result.data.item),
      related: {
        chapters: result.data.sameType.map(toChapter),
        articles: articles.map(toArticle),
        photoStories: photos.map(toPhotoStory),
        videos: videos.map(toVideo),
        videoOpinions: talks.map(toVideoOpinion),
        reports: reports.map(toInvestigativeReport),
      },
      seo: result.data.item.seo,
    };
  }
  if (result.status === 404) return null;
  const chapter = chapters.find((c) => c.id === id);
  return chapter ? { chapter, seo: null } : null;
}

export async function generateMetadata({ params }: PageProps<"/special/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "চ্যাপ্টারটি খুঁজে পাওয়া যায়নি" };
  return seoMetadata(data.seo, { title: data.chapter.title, description: data.chapter.intro, image: data.chapter.cover, type: "article" });
}

/** The status tag (চলমান/আসন্ন) depends on today's date, so the body renders per request. */
async function ChapterBody({ chapter, related }: { chapter: Chapter; related?: ChapterRelated }) {
  await connection();
  return <ChapterDetail chapter={chapter} today={todayInDhaka()} related={related} />;
}

export default async function ChapterRoute({ params }: PageProps<"/special/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();

  return (
    <>
      <Suspense key={data.chapter.id} fallback={<PageSkeleton label="চ্যাপ্টার লোড হচ্ছে…" />}>
        <ChapterBody chapter={data.chapter} related={data.related} />
      </Suspense>
      {data.related && <ViewTracker slug={data.chapter.id} />}
    </>
  );
}
