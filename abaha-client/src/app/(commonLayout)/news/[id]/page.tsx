import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { NewsDetail } from "@/components/news/NewsDetail";
import { articles } from "@/data/articles";
import { getContent, staticParams } from "@/lib/cms";
import { toArticle } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { Article } from "@/types/article";
import { getArticle } from "@/utils/article";

export function generateStaticParams() {
  return staticParams(["ARTICLE"], articles.map(({ id }) => id));
}

/**
 * The article from the CMS; when the CMS can't be reached, the shipped
 * article with the same id. A CMS "not found" means it was unpublished or
 * deleted, so the page is gone.
 */
async function load(id: string) {
  const result = await getContent(id, ["ARTICLE"]);
  if (result.ok) {
    const { item, related, popular } = result.data;
    return { article: toArticle(item), related: related.slice(0, 4).map(toArticle), mostRead: popular.slice(0, 5).map(toArticle), seo: item.seo, cms: true };
  }
  if (result.status === 404) return null;
  const article = getArticle(articles, id);
  return article ? { article, related: undefined as Article[] | undefined, mostRead: undefined as Article[] | undefined, seo: null, cms: false } : null;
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
      {data.cms && <ViewTracker slug={data.article.id} />}
    </>
  );
}
