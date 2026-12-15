import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { PhotoStoryDetail } from "@/components/photo/PhotoStoryDetail";
import { PhotoCardDetail } from "@/components/photo/PhotoCardDetail";
import { PhotoOpinionSection } from "@/components/photo/PhotoOpinionSection";
import { OpinionArticle } from "@/components/opinion/OpinionArticle";
import { photoOpinions, type PhotoCard, type PhotoOpinion, type PhotoStory } from "@/data/photos";
import { href, ROUTES, tabHref } from "@/constants/routes";
import { getContent, staticParams } from "@/lib/cms";
import { photoEntryFromCms, toPhotoCard, toPhotoOpinion, toPhotoStory } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { CmsBody, CmsSeo } from "@/types/cms";
import type { Author } from "@/data/opinion";
import { columnistByName } from "@/utils/opinion";
import { allPhotoEntryIds, getPhotoEntry, type PhotoEntry } from "@/utils/photos";

export function generateStaticParams() {
  return staticParams(["PHOTO_STORY", "PHOTO_CARD", "PHOTO_COMMENT"], allPhotoEntryIds());
}

interface Loaded {
  entry: PhotoEntry;
  /** Other items of the same kind; undefined = use the shipped ones. */
  stories?: PhotoStory[];
  cards?: PhotoCard[];
  comments: PhotoOpinion[];
  /** Set for CMS comments: the writer, and the rich body. */
  author?: Author;
  blocks?: CmsBody;
  seo: CmsSeo | null;
  cms: boolean;
}

async function load(id: string): Promise<Loaded | null> {
  const result = await getContent(id, ["PHOTO_STORY", "PHOTO_CARD", "PHOTO_COMMENT"]);
  if (result.ok) {
    const { item, sameType } = result.data;
    const { entry, author } = photoEntryFromCms(item);
    return {
      entry,
      stories: item.type === "PHOTO_STORY" ? sameType.map(toPhotoStory) : undefined,
      cards: item.type === "PHOTO_CARD" ? sameType.map(toPhotoCard) : undefined,
      comments: item.type === "PHOTO_COMMENT" ? sameType.map(toPhotoOpinion) : [],
      author,
      blocks: item.body,
      seo: item.seo,
      cms: true,
    };
  }
  if (result.status === 404) return null;
  const entry = getPhotoEntry(id);
  return entry
    ? { entry, comments: photoOpinions.filter((o) => entry.kind !== "comment" || o.id !== entry.opinion.id), seo: null, cms: false }
    : null;
}

function entryMeta(entry: PhotoEntry): { title: string; description: string; image?: string } {
  if (entry.kind === "story") return { title: entry.story.title, description: entry.story.description, image: entry.story.image };
  if (entry.kind === "card") return { title: entry.card.headline, description: entry.card.context, image: entry.card.image };
  return { title: entry.opinion.title, description: entry.opinion.summary, image: entry.opinion.image };
}

export async function generateMetadata({ params }: PageProps<"/photo/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "ছবিটি খুঁজে পাওয়া যায়নি" };
  return seoMetadata(data.seo, { ...entryMeta(data.entry), type: "article" });
}

const home = { label: "প্রচ্ছদ", to: "/" };
const photo = { label: "ছবি", to: ROUTES.PHOTO };

export default async function PhotoDetailRoute({ params }: PageProps<"/photo/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { entry } = data;

  if (entry.kind === "story") {
    const section = entry.source === "archive" ? "ফটো আর্কাইভ" : "আলোকচিত্র";
    return (
      <>
        <PhotoStoryDetail
          key={entry.story.id}
          story={entry.story}
          source={entry.source}
          pool={data.stories}
          crumbs={[home, photo, { label: section, to: tabHref(ROUTES.PHOTO, "tab", "photo") }]}
        />
        {data.cms && <ViewTracker slug={entry.story.id} />}
      </>
    );
  }

  if (entry.kind === "card") {
    return (
      <>
        <PhotoCardDetail
          key={entry.card.id}
          card={entry.card}
          pool={data.cards}
          crumbs={[home, photo, { label: "ফটোকার্ড", to: tabHref(ROUTES.PHOTO, "tab", "card") }]}
        />
        {data.cms && <ViewTracker slug={entry.card.id} />}
      </>
    );
  }

  const { opinion } = entry;
  const author = data.cms
    ? data.author!
    : (columnistByName(opinion.author) ?? { id: opinion.id, name: opinion.author, designation: opinion.role, avatar: opinion.avatar });
  return (
    <>
      <OpinionArticle
        key={opinion.id}
        crumbs={[home, photo, { label: "মন্তব্য", to: tabHref(ROUTES.PHOTO, "tab", "comment") }]}
        kicker="ছবি · মন্তব্য"
        title={opinion.title}
        excerpt={opinion.summary}
        author={author}
        authorHref={author.column ? href.author(author.id) : undefined}
        date={opinion.date}
        readMinutes={opinion.readMinutes}
        image={opinion.image}
        caption="ছবি: আবহ"
        body={opinion.body}
        blocks={data.blocks}
      >
        {data.comments.length > 0 && <PhotoOpinionSection opinions={data.comments} title="আরও মন্তব্য" />}
      </OpinionArticle>
      {data.cms && <ViewTracker slug={opinion.id} />}
    </>
  );
}
