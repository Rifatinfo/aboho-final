import { SectionHeading } from "@/components/home/SectionHeading";
import { StoryCard } from "@/components/home/StoryCard";
import { toStory } from "@/lib/cms-map";
import type { CmsPageResponse } from "@/types/cms";

/**
 * Sections added in the CMS (keys starting with "custom-") have no bespoke
 * component, so they render here, below the page's built-in sections, as a
 * card grid in the site's existing card style.
 */
export function CustomSections({ page }: { page: CmsPageResponse | null }) {
  if (!page) return null;
  const custom = Object.values(page.sections).filter((s) => s.key.startsWith("custom-") && s.items.length > 0);
  if (custom.length === 0) return null;
  return (
    <>
      {custom.map((section) => (
        <section key={section.key} aria-label={section.name} className="w-full bg-white py-12 lg:py-16">
          <div className="mx-auto max-w-site px-4 lg:px-6">
            <SectionHeading title={section.name} />
            <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {section.items.map((card) => (
                <li key={card.id}>
                  <StoryCard story={toStory(card)} video={card.type === "VIDEO" || card.type === "VIDEO_OPINION"} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}
