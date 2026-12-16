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
 * The home page's sections come from CMS › Pages › প্রচ্ছদ: only published
 * content from the database. A section with nothing to show is left out, and
 * if the CMS can't be reached the page shows no stories (never sample content).
 */
export default async function HomePage() {
  const result = await getPage("home");
  const cms = result.ok ? result.data : null;
  const items = (key: string) => (cms ? sectionItems(cms.sections, key).map(toStory) : []);
  const first = (key: string) => items(key)[0];

  const hero = first("hero");
  const newsLead = first("news-lead");
  const videoLead = first("video-lead");
  const editorialLead = first("editorial-lead");

  return (
    <div>
      {hero && (
        <HeroSection story={hero && { category: hero.category, title: hero.title, deck: hero.excerpt ?? "", image: hero.image, href: hero.href }} related={items("hero-related")} />
      )}
      {newsLead && <FeatureSection lead={newsLead} special={items("news-special")} grid={items("news-grid")} />}
      {videoLead && <VideoSection lead={videoLead} below={items("video-below")} side={items("video-side")} />}
      {items("photos").length > 0 && <PhotoStorySection stories={items("photos")} />}
      {editorialLead && <PodcastSection lead={editorialLead} episodes={items("editorial-list")} />}
      {items("fact-carousel").length > 0 && <DocumentarySection stories={items("fact-carousel")} />}
      <CustomSections page={cms} />
    </div>
  );
}
