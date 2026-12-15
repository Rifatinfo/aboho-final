import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CmsSeo, CmsSite } from "@/types/cms";
import { getSite } from "./cms";

type SitePage = CmsSite["pages"][number];

/** The CMS record of a listing page, or null when the CMS is unreachable. */
export async function getSitePage(key: string): Promise<SitePage | null> {
  const site = await getSite();
  return site.ok ? (site.data.pages.find((p) => p.key === key) ?? null) : null;
}

/** Pages hidden in the CMS answer "not found" (only when the CMS says so). */
export async function assertPageVisible(key: string) {
  const page = await getSitePage(key);
  if (page && !page.isVisible) notFound();
  return page;
}

/** Metadata from a CMS SEO block, with the given fallbacks. */
export function seoMetadata(seo: CmsSeo | null | undefined, fallback: { title: string; description?: string; image?: string; type?: "article" | "website" | "video.other" }): Metadata {
  const title = seo?.title || fallback.title;
  const description = seo?.description || fallback.description || undefined;
  const image = seo?.ogImage?.url ?? fallback.image;
  return {
    title,
    description,
    ...(seo?.keywords.length && { keywords: seo.keywords }),
    ...(seo?.canonicalUrl && { alternates: { canonical: seo.canonicalUrl } }),
    ...(seo?.noIndex && { robots: { index: false, follow: true } }),
    openGraph: { type: fallback.type ?? "website", locale: "bn_BD", title, description, ...(image && { images: [{ url: image }] }) },
  };
}

/** Listing-page metadata: the CMS page's title, description and SEO, else the shipped values. */
export async function pageMetadata(key: string, fallback: { title: string; description: string }): Promise<Metadata> {
  const page = await getSitePage(key);
  if (!page) return { title: fallback.title, description: fallback.description };
  return seoMetadata(page.seo, { title: page.title, description: page.description ?? fallback.description });
}

/** A page's tabs from the CMS as { id, label } (the main route becomes "all"). */
export function pageTabs(page: SitePage | null, allLabel?: string) {
  if (!page) return null;
  return page.tabs.map((t) => ({ id: t.kind === "ROOT" ? "all" : t.key, label: t.kind === "ROOT" ? (allLabel ?? t.label) : t.label }));
}
