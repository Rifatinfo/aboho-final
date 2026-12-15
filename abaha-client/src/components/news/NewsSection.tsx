import { newsGrid, newsLead, newsSpecial } from "../home/home";
import { SectionHeading } from "./SectionHeading";
import { StoryCard } from "./StoryCard";


export function NewsSection() {
  return (
    <section className="w-full bg-canvas py-12 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <SectionHeading title="খবর" />

        <div className="grid gap-8 lg:grid-cols-3">
          <a href="#" className="group relative block overflow-hidden lg:col-span-2">
            <img
              src={newsLead.image}
              alt=""
              className="aspect-[16/10] h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-black/35" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white md:p-7">
              <span className="text-xs text-white/80">{newsLead.category}</span>
              <h3 className="mt-1 max-w-[560px] font-display text-2xl font-bold leading-tight md:text-[30px]">{newsLead.title}</h3>
              <span className="mt-2 block text-xs text-white/70">{newsLead.time}</span>
            </div>
          </a>

          <div>
            <h3 className="border-b-2 border-brand pb-2 font-display text-lg font-bold text-brand">বিশেষ</h3>
            <ul>
              {newsSpecial.map((story) => (
                <li key={story.title} className="border-b border-line last:border-b-0">
                  <a href="#" className="group flex items-center gap-4 py-5">
                    <div className="flex-1">
                      <span className="text-xs text-brand">{story.category}</span>
                      <h4 className="mt-1 text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-brand">
                        {story.title}
                      </h4>
                      <span className="mt-1 block text-xs text-ink-faint">{story.time}</span>
                    </div>
                    <img src={story.image} alt="" className="h-[72px] w-24 shrink-0 object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4 md:gap-6">
          {newsGrid.map((story) => (
            <StoryCard key={story.title} {...story} />
          ))}
        </div>
      </div>
    </section>
  );
}
