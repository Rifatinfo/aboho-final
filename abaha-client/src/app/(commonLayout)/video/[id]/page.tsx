import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { VideoDetail } from "@/components/video/VideoDetail";
import { videoTabs } from "@/data/videos";
import { ROUTES, tabHref } from "@/constants/routes";
import { cmsUnavailable, getContent, staticParams } from "@/lib/cms";
import { toVideo } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { CmsSeo } from "@/types/cms";
import type { Video } from "@/types/video";

export function generateStaticParams() {
  return staticParams(["VIDEO"]);
}

interface Loaded {
  video: Video;
  subtype: string | null;
  upNext: Video[];
  more: Video[];
  sameCategory: boolean;
  popular: Video[];
  seo: CmsSeo | null;
}

async function load(id: string): Promise<Loaded | null> {
  const result = await getContent(id, ["VIDEO"]);
  if (result.ok) {
    const { item, sameSubtype, sameType, popular } = result.data;
    const video = toVideo(item);
    // Same category first, then the most watched of the rest (as before).
    const next = [...sameSubtype, ...popular.filter((p) => !sameSubtype.some((s) => s.id === p.id))].slice(0, 5).map(toVideo);
    const shown = new Set([video.id, ...next.map((v) => v.id)]);
    const same = sameSubtype.map(toVideo).filter((v) => !shown.has(v.id));
    const more = (same.length ? same : sameType.map(toVideo).filter((v) => !shown.has(v.id))).slice(0, 4);
    return { video, subtype: item.subtype, upNext: next, more, sameCategory: same.length > 0, popular: popular.slice(0, 5).map(toVideo), seo: item.seo };
  }
  if (result.status === 404) return null;
  cmsUnavailable(result.status);
}

export async function generateMetadata({ params }: PageProps<"/video/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "ভিডিওটি খুঁজে পাওয়া যায়নি" };
  return seoMetadata(data.seo, { title: data.video.title, description: data.video.description, image: data.video.image, type: "video.other" });
}

export default async function VideoDetailRoute({ params }: PageProps<"/video/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { video } = data;

  const tab = videoTabs.find((t) => t.id === data.subtype);
  const categoryHref = tabHref(ROUTES.VIDEO, "cat", tab?.id ?? "all");

  return (
    <>
      <VideoDetail
        key={video.id}
        video={video}
        crumbs={[{ label: "প্রচ্ছদ", to: "/" }, { label: "ভিডিও", to: ROUTES.VIDEO }, { label: video.category, to: categoryHref }]}
        categoryHref={categoryHref}
        upNext={data.upNext}
        about={tab?.blurb ? `${tab.label}: ${tab.blurb}` : undefined}
        more={{ title: data.sameCategory ? `আরও ${video.category}` : "আরও ভিডিও", viewAllHref: categoryHref, videos: data.more }}
        popular={data.popular}
      />
      <ViewTracker slug={video.id} />
    </>
  );
}
