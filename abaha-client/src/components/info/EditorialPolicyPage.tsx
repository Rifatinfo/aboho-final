import { InfoHero, InfoMoreLinks, INFO_CONTAINER, LATIN_TEXT } from "@/components/info/InfoPage";
import { ROUTES } from "@/constants/routes";
import { toBengaliDigits } from "@/utils/bengali";

type Policy = { id: string; title: string; body: React.ReactNode[] };

const CORRECTIONS_EMAIL = "corrections@aboho.net";

const POLICIES: Policy[] = [
  {
    id: "independence",
    title: "স্বাধীনতা ও নিরপেক্ষতা",
    body: [
      "আবহ কোনো রাজনৈতিক দল, সরকার, করপোরেট গোষ্ঠী বা বিজ্ঞাপনদাতার পক্ষে কাজ করে না। সম্পাদকীয় সিদ্ধান্ত নেয় কেবল সম্পাদকীয় বিভাগ।",
      'বিজ্ঞাপন ও স্পনসর করা কনটেন্ট স্পষ্টভাবে "বিজ্ঞাপন" বা "স্পনসরড" হিসেবে চিহ্নিত থাকে।',
    ],
  },
  {
    id: "verification",
    title: "তথ্য যাচাই",
    body: [
      "প্রকাশের আগে প্রতিটি তথ্য অন্তত দুটি স্বাধীন উৎসে যাচাই করা হয়। পরিসংখ্যানের ক্ষেত্রে মূল উৎস উল্লেখ করা হয়।",
      "ছবি ও ভিডিওর সত্যতা রিভার্স ইমেজ সার্চ, মেটাডেটা বিশ্লেষণ ও প্রত্যক্ষদর্শীর মাধ্যমে নিশ্চিত করা হয়।",
    ],
  },
  {
    id: "sources",
    title: "উৎসের সুরক্ষা",
    body: [
      "গোপন উৎসের পরিচয় রক্ষা আমাদের নৈতিক দায়িত্ব। নাম প্রকাশে অনিচ্ছুক উৎস কেবল তখনই ব্যবহার করা হয়, যখন তথ্যটি জনস্বার্থে গুরুত্বপূর্ণ এবং অন্যভাবে পাওয়া সম্ভব নয়।",
    ],
  },
  {
    id: "opinion",
    title: "মতামত ও সংবাদের পার্থক্য",
    body: [
      'মতামত বিভাগের লেখা লেখকের নিজস্ব এবং তা স্পষ্টভাবে "মতামত" হিসেবে চিহ্নিত। সংবাদ প্রতিবেদনে প্রতিবেদকের ব্যক্তিগত মত প্রকাশ করা হয় না।',
    ],
  },
  {
    id: "corrections",
    title: "সংশোধন ও প্রত্যাহার",
    body: [
      "ভুল ধরা পড়লে আমরা দ্রুত সংশোধন করি এবং লেখার নিচে সংশোধনের তারিখ ও কারণ উল্লেখ করি। গুরুতর ভুলের ক্ষেত্রে আলাদা সংশোধনী প্রকাশ করা হয়।",
      <>
        সংশোধনের অনুরোধ পাঠান:{" "}
        <a href={`mailto:${CORRECTIONS_EMAIL}`} className={`${LATIN_TEXT} transition-colors duration-150 hover:text-brand hover:underline`}>
          {CORRECTIONS_EMAIL}
        </a>
      </>,
    ],
  },
  {
    id: "protection",
    title: "শিশু ও ভুক্তভোগীর সুরক্ষা",
    body: [
      "শিশু, যৌন সহিংসতার শিকার ও ঝুঁকিপূর্ণ ব্যক্তিদের পরিচয় প্রকাশ করা হয় না। সংবেদনশীল ছবি প্রকাশের আগে সম্পাদকীয় পর্যালোচনা বাধ্যতামূলক।",
    ],
  },
];

/** "০১", "০২"… */
const sectionNumber = (i: number) => toBengaliDigits(String(i + 1).padStart(2, "0"));

/** The সম্পাদকীয় নীতি page linked from the footer: a contents list beside numbered policy sections. */
export function EditorialPolicyPage() {
  return (
    <div className="w-full bg-white">
      <InfoHero
        title="সম্পাদকীয় নীতি"
        image="/assets/Footer_img/4.jpg"
        description="আবহের প্রতিটি প্রতিবেদন যে নীতিমালা মেনে তৈরি ও প্রকাশিত হয় — পাঠকের আস্থার জন্য আমাদের অঙ্গীকার।"
      />

      <div className={`${INFO_CONTAINER} grid gap-12 py-14 md:grid-cols-[340px_1fr] md:gap-[41px] md:pb-[84px] md:pt-20`}>
        <aside className="md:sticky md:top-24 md:self-start">
          <nav aria-labelledby="policy-toc">
            <h2 id="policy-toc" className="border-b-2 border-brand pb-[5px] text-[15px] font-semibold text-brand">
              সূচিপত্র
            </h2>
            <ol className="mt-[9px]">
              {POLICIES.map((p, i) => (
                <li key={p.id} className="border-b border-ink-line">
                  <a href={`#${p.id}`} className="group flex items-baseline pb-[15px] pt-[9px] text-[15px] leading-[22.4px] text-ink transition-colors duration-150 hover:text-brand">
                    <span aria-hidden="true" className="w-8 shrink-0 text-sm text-brand/50">
                      {toBengaliDigits(String(i + 1))}
                    </span>
                    {p.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="space-y-12 md:space-y-[54px] md:pt-1">
          {POLICIES.map((p, i) => (
            <section key={p.id} id={p.id} aria-labelledby={`${p.id}-title`}>
              <p aria-hidden="true" className="text-sm font-bold leading-none text-[#1ba7bd] md:text-[14px]">
                {sectionNumber(i)}
              </p>
              <h2 id={`${p.id}-title`} className="mt-2 font-display text-[25px] font-bold md:mt-[7px] leading-[1.3] text-ink md:text-[29px]">
                {p.title}
              </h2>
              <div className="mt-3 space-y-4 md:max-w-[710px] text-base leading-[1.8] text-ink-muted md:text-[17px] md:leading-[31px]">
                {p.body.map((para, j) => (
                  <p key={j}>{para}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <InfoMoreLinks current={ROUTES.EDITORIAL_POLICY} />
    </div>
  );
}
