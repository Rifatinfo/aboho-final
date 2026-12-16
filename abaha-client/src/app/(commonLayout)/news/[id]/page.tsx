import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { NewsDetail } from "@/components/news/NewsDetail";
import { cmsUnavailable, getContent, staticParams } from "@/lib/cms";
import { toArticle } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";

export function generateStaticParams() {
  return staticParams(["ARTICLE"]);
}

/**
 * The article from the CMS. A CMS "not found" means it was unpublished or
 * deleted, so the page is gone.
 */
async function load(id: string) {
  const result = await getContent(id, ["ARTICLE"]);
  if (result.ok) {
    const { item, related, popular } = result.data;
    return { article: toArticle(item), related: related.slice(0, 4).map(toArticle), mostRead: popular.slice(0, 5).map(toArticle), seo: item.seo };
  }
  if (result.status === 404) return null;
  cmsUnavailable(result.status);
}

export async function generateMetadata({ params }: PageProps<"/news/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "লেখাটি খুঁজে পাওয়া যায়নি" };
  const { article } = data;
  const meta = seoMetadata(data.seo, { title: article.title, description: article.deck, image: article.image, type: "article" });
  return { ...meta, openGraph: { ...meta.openGraph, type: "article", authors: article.author ? [article.author] : undefined } };
}

export default async function NewsDetailPage({ params }: PageProps<"/news/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  return (
    <>
      <NewsDetail article={data.article} related={data.related} mostRead={data.mostRead} />
      <ViewTracker slug={data.article.id} />
    </>
  );
}
