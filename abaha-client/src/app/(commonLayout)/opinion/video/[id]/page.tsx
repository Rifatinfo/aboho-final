import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { VideoDetail } from "@/components/video/VideoDetail";
import { videoOpinions, type VideoOpinion } from "@/data/opinion";
import { videos } from "@/data/videos";
import { ROUTES, tabHref } from "@/constants/routes";
import { getContent, listContent, staticParams } from "@/lib/cms";
import { toVideo, toVideoOpinion } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { CmsSeo } from "@/types/cms";
import type { PlayableVideo, Video } from "@/types/video";
import { getVideoOpinion, videoOpinionAsVideo } from "@/utils/opinion";
import { mostWatched } from "@/utils/videos";

export function generateStaticParams() {
  return staticParams(["VIDEO_OPINION"], videoOpinions.map(({ id }) => id));
}

interface Loaded {
  item: VideoOpinion;
  youtubeId?: string;
  others: PlayableVideo[];
  popular: Video[];
  seo: CmsSeo | null;
  cms: boolean;
}

async function load(id: string): Promise<Loaded | null> {
  const result = await getContent(id, ["VIDEO_OPINION"]);
  if (result.ok) {
    const popular = await listContent({ types: ["VIDEO"], sort: "popular", limit: 5 });
    return {
      item: toVideoOpinion(result.data.item),
      youtubeId: result.data.item.youtubeId ?? undefined,
      others: result.data.sameType.map((c) => videoOpinionAsVideo(toVideoOpinion(c))),
      popular: popular.ok ? popular.data.items.map(toVideo) : [],
      seo: result.data.item.seo,
      cms: true,
    };
  }
  if (result.status === 404) return null;
  const item = getVideoOpinion(id);
  return item
    ? { item, others: videoOpinions.filter((v) => v.id !== item.id).map(videoOpinionAsVideo), popular: mostWatched(videos, 5), seo: null, cms: false }
    : null;
}

export async function generateMetadata({ params }: PageProps<"/opinion/video/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "ভিডিওটি খুঁজে পাওয়া যায়নি" };
  return seoMetadata(data.seo, { title: data.item.title, description: data.item.description, image: data.item.image, type: "video.other" });
}

export default async function VideoOpinionRoute({ params }: PageProps<"/opinion/video/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { item, others } = data;
  const listing = tabHref(ROUTES.OPINION, "tab", "video");

  return (
    <>
      <VideoDetail
        key={item.id}
        video={{ ...videoOpinionAsVideo(item), youtubeId: data.youtubeId }}
        crumbs={[{ label: "প্রচ্ছদ", to: "/" }, { label: "সম্পাদকীয়", to: ROUTES.OPINION }, { label: "ভিডিও মতামত", to: listing }]}
        categoryHref={listing}
        upNext={others}
        about="ভিডিও মতামত: বিশেষজ্ঞ ও কলামিস্টরা ক্যামেরার সামনে সমসাময়িক প্রশ্নের বিশ্লেষণ করেন। মতামত বক্তার নিজস্ব।"
        facts={[
          { label: "বক্তা", value: item.speaker },
          { label: "পরিচয়", value: item.role },
        ]}
        more={{ title: "আরও ভিডিও মতামত", viewAllHref: listing, videos: others }}
        popular={data.popular}
      />
      {data.cms && <ViewTracker slug={item.id} />}
    </>
  );
}
