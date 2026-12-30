import { InfoHero, InfoMoreLinks, INFO_CONTAINER, LATIN_TEXT } from "@/components/info/InfoPage";
import { LegalToc } from "@/components/info/LegalToc";
import { toBengaliDigits } from "@/utils/bengali";

/**
 * Layout of the legal pages (গোপনীয়তা নীতি, ব্যবহারের শর্তাবলি): the same photo hero,
 * contents list and numbered sections as সম্পাদকীয় নীতি, with tables, dash lists and
 * highlighted notes inside the sections.
 */

export type LegalBlock =
  | { type: "p"; text: React.ReactNode }
  | { type: "list"; items: React.ReactNode[] }
  | { type: "table"; head: [string, string]; rows: [React.ReactNode, React.ReactNode][] }
  | { type: "note"; text: React.ReactNode };

export type LegalSection = { id: string; title: string; blocks: LegalBlock[] };

/** Accent used for the section numbers, list dashes and note bar (as on সম্পাদকীয় নীতি). */
const ACCENT = "#1ba7bd";

/** An email address inside running Bengali text. */
export function LegalEmail({ email }: { email: string }) {
  return (
    <a href={`mailto:${email}`} className={`${LATIN_TEXT} text-brand transition-colors duration-150 hover:underline`}>
      {email}
    </a>
  );
}

/** Latin words (the domain) inside running Bengali text. */
export function Latin({ children }: { children: React.ReactNode }) {
  return <span className={LATIN_TEXT}>{children}</span>;
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case "p":
      return <p>{block.text}</p>;
    case "list":
      return (
        <ul className="space-y-2.5">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden="true" className="mt-[0.8em] h-[3px] w-3 shrink-0 rounded-full" style={{ backgroundColor: ACCENT }} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full border-t border-ink-line text-left text-[15px] leading-[1.7] md:text-base">
            <thead>
              <tr className="border-b border-ink-line">
                {block.head.map((h) => (
                  <th key={h} scope="col" className="py-3 pr-6 text-sm font-semibold text-brand first:w-[36%]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map(([label, value], i) => (
                <tr key={i} className="border-b border-ink-line align-top">
                  <th scope="row" className="py-4 pr-6 font-bold text-ink">
                    {label}
                  </th>
                  <td className="py-4 text-ink-muted">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "note":
      return (
        <p className="border-l-[3px] bg-surface px-5 py-4 text-[15px] leading-[1.8] text-ink md:text-base" style={{ borderColor: ACCENT }}>
          {block.text}
        </p>
      );
  }
}

export function LegalPage({
  title,
  description,
  image,
  updated,
  sections,
  current,
}: {
  title: string;
  description: string;
  image: string;
  /** Last-updated date, already in Bengali ("২৬ ডিসেম্বর ২০২৬"). */
  updated: string;
  sections: LegalSection[];
  /** This page's route, left out of the "আরও জানুন" grid. */
  current: string;
}) {
  return (
    <div className="w-full bg-white">
      <InfoHero title={title} image={image} description={description} />

      <div className={`${INFO_CONTAINER} grid gap-12 py-14 md:grid-cols-[340px_1fr] md:gap-[41px] md:pb-[84px] md:pt-20`}>
        <aside className="md:sticky md:top-24 md:self-start">
          <LegalToc items={sections.map(({ id, title }) => ({ id, title }))} />
          <p className="mt-5 text-sm text-ink-faint">সর্বশেষ হালনাগাদ: {updated}</p>
        </aside>

        <div className="min-w-0 space-y-12 md:space-y-[54px] md:pt-1">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24">
              <p aria-hidden="true" className="text-sm font-bold leading-none md:text-[14px]" style={{ color: ACCENT }}>
                {toBengaliDigits(String(i + 1).padStart(2, "0"))}
              </p>
              <h2 id={`${s.id}-title`} className="mt-2 font-display text-[25px] font-bold leading-[1.3] text-ink md:mt-[7px] md:text-[29px]">
                {s.title}
              </h2>
              <div className="mt-3 space-y-4 text-base leading-[1.8] text-ink-muted md:max-w-[710px] md:text-[17px] md:leading-[31px]">
                {s.blocks.map((b, j) => (
                  <Block key={j} block={b} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <InfoMoreLinks current={current} />
    </div>
  );
}
