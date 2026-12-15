
import { PlayBadge } from '@/components/home/PlayBadge';
import { SectionHeading } from './SectionHeading';
import { StoryCard } from './StoryCard';
import { videoBottomLarge, videoBottomSmall, videoLead, videoSide } from '../home/home';


export function VideoSection() {
  return (
    <section className="w-full bg-white py-12 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <SectionHeading title="ভিডিও" />

        <div className="grid gap-6 lg:grid-cols-12">
          <a href="#" className="group relative block overflow-hidden lg:col-span-7">
            <img src={videoLead.image} alt="" className="aspect-[16/9] h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
            <span className="absolute inset-0 flex items-center justify-center">
              <PlayBadge size="lg" />
            </span>
            <div className="absolute inset-x-0 bottom-0 p-5 text-white md:p-6">
              <span className="text-xs text-white/80">{videoLead.category}</span>
              <h3 className="mt-1 font-display text-xl font-bold leading-tight md:text-[26px]">{videoLead.title}</h3>
            </div>
          </a>

          <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:col-span-5">
            {videoSide.map((v) => (
              <StoryCard key={v.title} {...v} aspect="aspect-[16/9]" />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-5 lg:col-span-7">
            {videoBottomLarge.map((v) => (
              <StoryCard key={v.title} {...v} aspect="aspect-[16/9]" />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-5 lg:col-span-5">
            {videoBottomSmall.map((v) => (
              <StoryCard key={v.title} {...v} aspect="aspect-[16/9]" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
