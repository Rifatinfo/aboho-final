import { CustomSections } from "@/components/cms/CustomSections";
import { DocumentarySection } from "@/components/home/DocumentarySection";
import { FeatureSection } from "@/components/home/FeatureSection";
import { HeroSection } from "@/components/home/HeroSection";
import { LatestSection } from "@/components/home/LatestSection";
import { PhotoStorySection } from "@/components/home/PhotoStorySection";
import { PodcastSection, type HouseEditorial } from "@/components/home/PodcastSection";
import { VideoSection } from "@/components/home/VideoSection";
import { getPage, listContent } from "@/lib/cms";
import { sectionItems, toStory } from "@/lib/cms-map";
import type { CmsCard } from "@/types/cms";
import { HOME_LATEST_TYPES, homeLatestLoad, pickHomeLatest, toLatestStory, type LatestSlots } from "@/lib/latest";

/**
 * The home page's sections come from CMS › Pages › প্রচ্ছদ: only published
 * content from the database. A section with nothing to show is left out, and
 * if the CMS can't be reached the page shows no stories (never sample content).
 */
/** An editorial card in the home সম্পাদকীয় lead's shape. */
function toHouseEditorial(card: CmsCard): HouseEditorial {
  return {
    title: card.title,
    image: card.image?.url ?? card.thumbnail?.url ?? "",
    href: card.href ?? `/opinion/${card.slug}`,
    dateLabel: card.dateLabel,
    excerpt: card.excerpt ?? card.description ?? undefined,
    author: card.author?.name ?? card.byline ?? "সম্পাদকমণ্ডলী",
    designation: card.author?.designation ?? "আবহ",
  };
}

export default async function HomePage() {
  const [result, opinion] = await Promise.all([getPage("home"), getPage("opinion")]);
  const cms = result.ok ? result.data : null;
  // সম্পাদকীয় lead: the piece pinned in CMS › প্রচ্ছদ › সম্পাদকীয় — lead; with nothing pinned,
  // the house editorial from the সম্পাদকীয় page (its সম্পাদকীয় নিবন্ধ section).
  const editorialCard =
    (cms ? sectionItems(cms.sections, "editorial-lead")[0] : undefined) ??
    (opinion.ok ? sectionItems(opinion.data.sections, "editorial")[0] : undefined);
  const editorial = editorialCard ? toHouseEditorial(editorialCard) : null;
  const items = (key: string) => (cms ? sectionItems(cms.sections, key).map(toStory) : []);
  const first = (key: string) => items(key)[0];

  const heroes = items("hero");
  const newsLead = first("news-lead");
  const videoLead = first("video-lead");

  // সর্বশেষ (articles only): the lead is picked in CMS › প্রচ্ছদ › সর্বশেষ — lead (the newest
  // article when nothing is pinned). In the list beside it, articles given a serial (1–5) in
  // the CMS keep their place; the other places show the newest articles, without repeating
  // the hero's stories or the lead.
  const heroIds = heroes.map((h) => h.id);
  const leadCard = cms ? sectionItems(cms.sections, "latest-lead")[0] : undefined;
  const latestLead = leadCard ? toLatestStory(leadCard) : null;
  const serials = cms?.sections["latest-list"];
  const latestSlots: LatestSlots = (serials?.slots ?? []).map((slug) => {
    const card = slug && slug !== latestLead?.id ? serials?.items.find((c) => c.slug === slug) : undefined;
    return card ? toLatestStory(card) : null;
  });
  const fixed = latestSlots.filter(Boolean).length;
  // Hero stories are skipped while there are enough other articles, and only fill the rest;
  // articles with a video never fill it.
  const latestResult = await listContent({
    types: HOME_LATEST_TYPES,
    limit: homeLatestLoad(Boolean(latestLead), heroIds.length, fixed),
    exclude: latestLead ? [latestLead.id] : undefined,
  });
  const latest = pickHomeLatest(latestResult.ok ? latestResult.data.items.map(toLatestStory) : [], heroIds, Boolean(latestLead), latestSlots);

  return (
    <div>
      {heroes.length > 0 && (
        <HeroSection stories={heroes.map((h) => ({ category: h.category, title: h.title, deck: h.excerpt ?? "", image: h.image, href: h.href }))} />
      )}
      {(latestLead || latest.length > 0) && <LatestSection lead={latestLead} initial={latest} hero={heroIds.join(",")} slots={latestSlots} />}
      {newsLead && <FeatureSection lead={newsLead} special={items("news-special")} grid={items("news-grid")} />}
      {videoLead && <VideoSection lead={videoLead} below={items("video-below")} side={items("video-side")} />}
      {items("photos").length > 0 && <PhotoStorySection stories={items("photos")} />}
      {(editorial || items("editorial-list").length > 0) && <PodcastSection editorial={editorial} episodes={items("editorial-list")} />}
      {items("fact-carousel").length > 0 && <DocumentarySection stories={items("fact-carousel")} />}
      <CustomSections page={cms} />
    </div>
  );
}
