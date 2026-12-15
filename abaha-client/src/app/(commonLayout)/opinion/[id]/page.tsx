import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTracker } from "@/components/cms/ViewTracker";
import { OpinionArticle } from "@/components/opinion/OpinionArticle";
import { OpinionList } from "@/components/opinion/OpinionList";
import { OpinionQuoteGrid } from "@/components/opinion/OpinionQuoteGrid";
import { JournalHeading } from "@/components/opinion/JournalHeading";
import { getAuthor, opinions, type Opinion } from "@/data/opinion";
import { href, ROUTES } from "@/constants/routes";
import { getContent, staticParams } from "@/lib/cms";
import { toOpinion } from "@/lib/cms-map";
import { seoMetadata } from "@/lib/page-meta";
import type { CmsSeo } from "@/types/cms";
import { allOpinions, getColumnist, getOpinion, opinionKicker, opinionsBy } from "@/utils/opinion";

export function generateStaticParams() {
  return staticParams(["OPINION"], allOpinions.map(({ id }) => id));
}

interface Loaded {
  opinion: Opinion;
  kicker: string;
  caption?: string;
  byAuthor: Opinion[];
  more: Opinion[];
  seo: CmsSeo | null;
  cms: boolean;
}

const EDITORIAL_AUTHOR = "a-editor";

async function load(id: string): Promise<Loaded | null> {
  const result = await getContent(id, ["OPINION"]);
  if (result.ok) {
    const { item, byAuthor, popular } = result.data;
    const opinion = toOpinion(item);
    const kicker =
      (typeof item.data.kicker === "string" && item.data.kicker) || (opinion.authorId === EDITORIAL_AUTHOR ? "সম্পাদকীয়" : (opinion.author?.column ?? "মতামত"));
    // Only columnists get a "more by this writer" list.
    const mine = opinion.author?.column ? byAuthor.filter((o) => o.type === "OPINION").slice(0, 3) : [];
    const shown = new Set(mine.map((o) => o.id));
    return {
      opinion,
      kicker,
      caption: item.imageCaption ?? (opinion.image ? "ছবি: আবহ" : undefined),
      byAuthor: mine.map(toOpinion),
      more: popular.filter((o) => !shown.has(o.id) && o.author?.slug !== EDITORIAL_AUTHOR).slice(0, 4).map(toOpinion),
      seo: item.seo,
      cms: true,
    };
  }
  if (result.status === 404) return null;
  const opinion = getOpinion(id);
  if (!opinion) return null;
  const byAuthor = getColumnist(opinion.authorId) ? opinionsBy(opinion.authorId, opinion.id).slice(0, 3) : [];
  const shown = new Set([opinion.id, ...byAuthor.map((o) => o.id)]);
  return {
    opinion,
    kicker: opinionKicker(opinion),
    caption: opinion.id === "op-hero" ? "জাতীয় সংসদ ভবন। ছবি: আবহ" : opinion.image ? "ছবি: আবহ" : undefined,
    byAuthor,
    more: opinions.filter((o) => o.tags.includes("popular") && !shown.has(o.id)).slice(0, 4),
    seo: null,
    cms: false,
  };
}

export async function generateMetadata({ params }: PageProps<"/opinion/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id);
  if (!data) return { title: "লেখাটি খুঁজে পাওয়া যায়নি" };
  const { opinion } = data;
  const author = opinion.author ?? getAuthor(opinion.authorId);
  const meta = seoMetadata(data.seo, { title: opinion.title, description: opinion.excerpt, image: opinion.image, type: "article" });
  return { ...meta, authors: [{ name: author.name }], openGraph: { ...meta.openGraph, type: "article", authors: [author.name] } };
}

export default async function OpinionDetailRoute({ params }: PageProps<"/opinion/[id]">) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { opinion, kicker, byAuthor, more } = data;
  const author = opinion.author ?? getAuthor(opinion.authorId);

  return (
    <>
      <OpinionArticle
        key={opinion.id}
        crumbs={[{ label: "প্রচ্ছদ", to: "/" }, { label: "সম্পাদকীয়", to: ROUTES.OPINION }, { label: kicker }]}
        kicker={kicker}
        title={opinion.title}
        excerpt={opinion.excerpt}
        author={author}
        authorHref={author.column ? href.author(author.id) : undefined}
        date={opinion.date}
        readMinutes={opinion.readMinutes}
        image={opinion.image}
        caption={data.caption}
        body={opinion.body}
        blocks={opinion.blocks}
        audio={opinion.audio}
        quote={opinion.quote}
        disclaimer={opinion.authorId !== EDITORIAL_AUTHOR}
      >
        {byAuthor.length > 0 && (
          <section aria-label="এই লেখকের আরও লেখা" className="mx-auto max-w-[1105px] px-5 pb-14 md:pb-16">
            <JournalHeading title={`${author.name}-এর আরও লেখা`} />
            <OpinionList opinions={byAuthor} showAuthor={false} />
          </section>
        )}
        {more.length > 0 && (
          <section aria-label="আরও মতামত" className="border-t border-ink/10 bg-paper py-14 md:py-16">
            <div className="mx-auto max-w-[1105px] px-5">
              <JournalHeading title="আলোচিত মতামত" note="এই সপ্তাহে সবচেয়ে বেশি পঠিত" />
              <OpinionQuoteGrid opinions={more} />
            </div>
          </section>
        )}
      </OpinionArticle>
      {data.cms && <ViewTracker slug={opinion.id} />}
    </>
  );
}
