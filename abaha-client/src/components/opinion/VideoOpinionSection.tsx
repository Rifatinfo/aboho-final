import Link from 'next/link';
import { PlayBadge } from '@/components/home/PlayBadge';
import { JournalHeading } from './JournalHeading';
import { href } from '@/constants/routes';
import type { VideoOpinion } from '@/data/opinion';

export function VideoOpinionSection({ videos }: { videos: VideoOpinion[] }) {
  const [lead, ...rest] = videos;
  if (!lead) return null;

  return (
    <section aria-label="ভিডিও মতামত" className="bg-brand py-14 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <JournalHeading title="ভিডিও মতামত" note="ক্যামেরার সামনে বিশ্লেষণ" dark />
        <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <Link href={href.opinionVideo(lead.id)} className="group block">
            <Thumb video={lead} large />
            <h3 className="mt-5 font-display text-2xl font-bold leading-snug text-white transition-colors duration-150 group-hover:text-brand-accent md:text-3xl">
              {lead.title}
            </h3>
            <p className="mt-2 text-sm text-white/70">
              <span className="font-semibold text-white">{lead.speaker}</span> · {lead.role} · {lead.date}
            </p>
          </Link>
          <ul className="divide-y divide-white/20">
            {rest.map((v) => (
              <li key={v.id} className="py-4 first:pt-0">
                <Link href={href.opinionVideo(v.id)} className="group grid grid-cols-[140px_1fr] items-start gap-4">
                  <Thumb video={v} />
                  <div className="min-w-0">
                    <h3 className="line-clamp-3 font-semibold leading-snug text-white transition-colors duration-150 group-hover:text-brand-accent">
                      {v.title}
                    </h3>
                    <p className="mt-1 text-xs text-white/60">{v.speaker} · {v.role}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Thumb({ video, large = false }: { video: VideoOpinion; large?: boolean }) {
  return (
    <div className="relative aspect-video overflow-hidden bg-brand-dark">
      <img
        src={video.image}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <PlayBadge size={large ? 'lg' : 'sm'} />
      </span>
      <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">{video.duration}</span>
    </div>
  );
}
