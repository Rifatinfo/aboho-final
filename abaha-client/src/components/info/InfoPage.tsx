import Link from "next/link";
import { ArrowUpRightIcon, ChevronRightIcon, MailIcon, QuoteIcon, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/constants/routes";

/**
 * Shared pieces of the site's information pages (তথ্য, সম্পাদকীয় নীতি…):
 * the photo hero and the "আরও জানুন" link grid. Sizes follow the design at 1920px.
 */

/** Latin text (emails) in the system sans: Purno's own Latin letters are serif. */
export const LATIN_TEXT = "font-[system-ui,sans-serif]";

/** Content column: 1105px wide on desktop, as in the design. */
export const INFO_CONTAINER = "mx-auto w-full max-w-[1145px] px-5";

/** Section heading; pages add their desktop size (`md:text-[36px]`…). */
export const INFO_H2 = "font-display text-[30px] font-extrabold leading-[1.25] text-brand";

/** Every information page, in the order of the "আরও জানুন" grid. "#" until the page exists. */
const INFO_LINKS: { label: string; href: string }[] = [
  { label: "তথ্য", href: ROUTES.ABOUT },
  { label: "সম্পাদকীয় নীতি", href: ROUTES.EDITORIAL_POLICY },
  { label: "যোগাযোগ", href: ROUTES.CONTACT },
  { label: "সহযোগিতা", href: "#" },
  { label: "আমাদের টিম", href: ROUTES.TEAM },
  { label: "লেখা পাঠান", href: ROUTES.SUBMIT },
  { label: "বিজ্ঞাপন দিন", href: ROUTES.ADVERTISE },
  { label: "ক্যারিয়ার", href: ROUTES.CAREERS },
];

/** Full-width photo under a brand overlay: breadcrumb, title, accent bar and intro. */
export function InfoHero({
  title,
  description,
  image,
  descriptionWidth = "max-w-[680px]",
}: {
  title: string;
  description: string;
  image: string;
  /** The intro's measure; a page can widen it so its lines break where the design's do. */
  descriptionWidth?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-dark">
      <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-dark/80" />
      <div className={`${INFO_CONTAINER} flex min-h-[360px] flex-col justify-end pb-14 pt-24 md:min-h-[460px] md:pb-16`}>
        <nav aria-label="ব্রেডক্রাম্ব" className="flex items-center gap-2 text-[14px] leading-5 text-white/65">
          <Link href="/" className="hover:text-white hover:underline">
            প্রচ্ছদ
          </Link>
          <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
          <span aria-current="page" className="text-white">
            {title}
          </span>
        </nav>
        <h1 className="mt-3 font-display text-[44px] font-extrabold leading-[1.2] text-white md:pl-1 md:text-[57px]">{title}</h1>
        <span aria-hidden="true" className="mt-5 block h-1 w-16 bg-brand-tint" />
        <p className={`mt-5 ${descriptionWidth} text-[17px] leading-[1.6] text-white/85 md:text-[21px] md:leading-[28px]`}>{description}</p>
      </div>
    </section>
  );
}

/** The "আরও জানুন" grid: links to the other information pages (the current one left out). */
export function InfoMoreLinks({ current }: { current: string }) {
  return (
    <section aria-labelledby="info-more" className="border-t border-ink-line">
      <div className={`${INFO_CONTAINER} py-14 md:pt-[54px]`}>
        <h2 id="info-more" className="text-[15px] font-semibold text-brand">
          আরও জানুন
        </h2>
        <ul className="mt-[19px] grid border-t border-ink-line sm:grid-cols-2 lg:grid-cols-4">
          {INFO_LINKS.filter((l) => l.href !== current).map((l) => (
            <li key={l.label} className="border-b border-ink-line">
              <Link
                href={l.href}
                className="group flex h-[60px] items-center justify-between gap-3 pr-5 text-[17px] font-bold text-ink transition-colors duration-150 hover:text-brand md:text-[19px]"
              >
                {l.label}
                <ArrowUpRightIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-colors duration-150 group-hover:text-brand" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export type IconCard = { icon: LucideIcon; title: string; text: string };

/** A row of four white cards joined by 1px lines, each with an icon in a tinted circle. */
export function InfoIconCards({ items, className = "" }: { items: IconCard[]; className?: string }) {
  return (
    <ul className={`grid gap-px border border-ink-line bg-ink-line sm:grid-cols-2 lg:grid-cols-4 ${className}`}>
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className="bg-white p-7">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Icon aria-hidden="true" className="h-[22px] w-[22px]" />
          </span>
          <h3 className="mt-[21px] text-[21px] font-bold leading-[1.4] text-ink">{title}</h3>
          <p className="mt-2 text-[15px] leading-[23px] text-ink-muted md:text-base md:leading-[25px]">{text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Brand band of four big figures, split by faint lines. */
export function InfoStatsBand({ items }: { items: { value: string; label: string }[] }) {
  return (
    <section aria-label="পরিসংখ্যান" className="bg-brand text-white">
      <dl className={`${INFO_CONTAINER} grid grid-cols-2 gap-y-8 py-10 lg:grid-cols-4 lg:gap-y-0 lg:py-0`}>
        {items.map((s, i) => (
          <div
            key={s.label}
            className={`flex flex-col-reverse justify-center lg:h-[148px] lg:pb-1 ${i % 2 ? "border-l border-white/15 pl-6" : ""} ${
              i > 0 ? "lg:border-l lg:border-white/15 lg:pl-8" : ""
            }`}
          >
            <dt className="mt-[9px] text-[15px] leading-5 text-white/80 md:text-[16px]">{s.label}</dt>
            <dd className="font-display text-[36px] font-extrabold leading-none md:text-[44px]">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Dark band with a centred quote and who said it. */
export function InfoQuote({ quote, name, role }: { quote: string; name: string; role: string }) {
  return (
    <section className="bg-brand-dark py-16 text-center md:pb-[97px] md:pt-24">
      <figure className="mx-auto max-w-[880px] px-5">
        <QuoteIcon aria-hidden="true" className="mx-auto h-10 w-10 text-brand-tint" />
        <blockquote className="mt-[19px] font-display text-2xl font-bold leading-[1.5] text-white md:text-[34px] md:leading-[50px]">
          {quote}
        </blockquote>
        <figcaption className="mt-8 text-[15px] text-white/70 md:text-[16.5px]">
          <span className="font-bold text-white">{name}</span> · {role}
        </figcaption>
      </figure>
    </section>
  );
}

/** Heading, intro and a direct email on the left; the page's form on the right. */
export function InfoFormSection({
  title,
  intro,
  email,
  children,
  className = "bg-surface py-16 md:py-24",
}: {
  title: string;
  intro: string;
  email: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className={`${INFO_CONTAINER} grid items-start gap-10 md:grid-cols-[325px_715px] md:gap-16`}>
        <div className="md:-mt-0.5">
          <h2 className={`${INFO_H2} md:text-[37px]`}>{title}</h2>
          <p className="mt-4 text-base leading-[1.8] text-ink-muted md:mt-[13px] md:text-[17px] md:leading-8">{intro}</p>
          <div className="mt-8 border-t border-ink-line pt-6 md:mt-[27px] md:pt-[21px]">
            <p className="text-sm text-ink-muted">সরাসরি ইমেইল করতে চাইলে</p>
            <a
              href={`mailto:${email}`}
              className="mt-2 inline-flex items-center gap-2 text-[17px] font-bold text-brand transition-colors duration-150 hover:underline"
            >
              <MailIcon aria-hidden="true" className="h-[18px] w-[18px]" />
              <span className={`${LATIN_TEXT} font-semibold`}>{email}</span>
            </a>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
