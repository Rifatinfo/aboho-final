import { CustomSections } from "@/components/cms/CustomSections";
import { DocumentarySection } from "@/components/home/DocumentarySection";
import { FeatureSection } from "@/components/home/FeatureSection";
import { HeroSection } from "@/components/home/HeroSection";
import { PhotoStorySection } from "@/components/home/PhotoStorySection";
import { PodcastSection } from "@/components/home/PodcastSection";
import { VideoSection } from "@/components/home/VideoSection";
import { getPage } from "@/lib/cms";
import { sectionItems, toStory } from "@/lib/cms-map";

/**
 * The home page's sections come from CMS › Pages › প্রচ্ছদ. When the CMS
 * can't be reached each section shows the content the site shipped with.
 */
export default async function HomePage() {
  const result = await getPage("home");
  const cms = result.ok ? result.data : null;
  const items = (key: string) => (cms ? sectionItems(cms.sections, key).map(toStory) : undefined);
  const first = (key: string) => items(key)?.[0];

  const hero = first("hero");
  const newsLead = first("news-lead");
  const videoLead = first("video-lead");
  const editorialLead = first("editorial-lead");

  return (
    <div>
      {(!cms || hero) && (
        <HeroSection story={hero && { category: hero.category, title: hero.title, deck: hero.excerpt ?? "", image: hero.image, href: hero.href }} related={items("hero-related")} />
      )}
      {(!cms || newsLead) && <FeatureSection lead={newsLead} special={items("news-special")} grid={items("news-grid")} />}
      {(!cms || videoLead) && <VideoSection lead={videoLead} below={items("video-below")} side={items("video-side")} />}
      {(!cms || Boolean(items("photos")?.length)) && <PhotoStorySection stories={items("photos")} />}
      {(!cms || editorialLead) && <PodcastSection lead={editorialLead} episodes={items("editorial-list")} />}
      {(!cms || Boolean(items("fact-carousel")?.length)) && <DocumentarySection stories={items("fact-carousel")} />}
      <CustomSections page={cms} />
    </div>
  );
}
