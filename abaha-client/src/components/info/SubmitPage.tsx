import { BarChart3Icon, BookOpenIcon, PenLineIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { InfoForm } from "@/components/info/InfoForm";
import {
  InfoFormSection,
  InfoHero,
  InfoIconCards,
  InfoMoreLinks,
  INFO_CONTAINER,
  INFO_H2,
  type IconCard,
} from "@/components/info/InfoPage";
import { ROUTES } from "@/constants/routes";
import { toBengaliDigits } from "@/utils/bengali";

const KINDS: IconCard[] = [
  { icon: PenLineIcon, title: "মতামত", text: "সমসাময়িক ইস্যুতে যুক্তিনির্ভর বিশ্লেষণ, ৮০০–১২০০ শব্দ।" },
  { icon: BookOpenIcon, title: "ফিচার", text: "মানুষ, স্থান ও ঐতিহ্যের গল্প, ১২০০–২৫০০ শব্দ।" },
  { icon: SparklesIcon, title: "ছবির গল্প", text: "৮–১৫টি ছবি ও ক্যাপশনসহ একটি দৃশ্যগত গল্প।" },
  { icon: BarChart3Icon, title: "ডেটা স্টোরি", text: "উন্মুক্ত তথ্য বিশ্লেষণ করে নতুন অন্তর্দৃষ্টি।" },
];

const STEPS = [
  { title: "ফর্ম পূরণ", text: "শিরোনাম, সারসংক্ষেপ ও আপনার পরিচিতি দিন।" },
  { title: "সম্পাদকীয় পর্যালোচনা", text: "৭ কার্যদিবসের মধ্যে সম্পাদক আপনাকে জানাবেন।" },
  { title: "সম্পাদনা", text: "প্রয়োজনে সম্পাদকের সঙ্গে মিলে লেখা পরিমার্জন।" },
  { title: "প্রকাশ ও সম্মানী", text: "প্রকাশিত লেখার জন্য নির্ধারিত সম্মানী প্রদান।" },
];

const FAQ = [
  {
    q: "আগে অন্য কোথাও প্রকাশিত লেখা পাঠানো যাবে?",
    a: "না, আমরা কেবল মৌলিক ও অপ্রকাশিত লেখা প্রকাশ করি। আপনার ব্যক্তিগত ব্লগে প্রকাশিত লেখাও এর আওতায় পড়ে।",
  },
  {
    q: "লেখার সম্মানী কত?",
    a: "লেখার ধরন, দৈর্ঘ্য ও গবেষণার পরিমাণ অনুযায়ী সম্মানী নির্ধারিত হয়। লেখা গৃহীত হলে সম্পাদক আপনাকে বিস্তারিত জানাবেন।",
  },
  {
    q: "ছদ্মনামে লেখা যাবে?",
    a: "সাধারণত না। তবে নিরাপত্তার ঝুঁকি থাকলে সম্পাদকের অনুমতিক্রমে ছদ্মনামে প্রকাশ করা যায়; সে ক্ষেত্রেও আপনার আসল পরিচয় আমাদের জানাতে হবে।",
  },
];

/** The লেখা পাঠান page linked from the footer. */
export function SubmitPage({ email }: { email: string }) {
  return (
    <div className="w-full bg-white">
      <InfoHero
        title="লেখা পাঠান"
        image="/assets/Footer_img/12.jpg"
        description="আপনার কাছে কি এমন গল্প, বিশ্লেষণ বা ছবি আছে যা মানুষের জানা দরকার? আবহে প্রকাশের জন্য পাঠান।"
      />

      {/* What we publish */}
      <section className="bg-surface py-16 md:pb-[97px] md:pt-[94px]">
        <div className={INFO_CONTAINER}>
          <h2 className={`${INFO_H2} md:text-[36px]`}>যা আমরা প্রকাশ করি</h2>
          <InfoIconCards items={KINDS} className="mt-10 md:mt-[42px]" />
        </div>
      </section>

      {/* Process */}
      <section className={`${INFO_CONTAINER} py-16 md:pb-[98px] md:pt-[94px]`}>
        <h2 className={`${INFO_H2} md:text-[36px]`}>জমা দেওয়ার প্রক্রিয়া</h2>
        <ol className="relative mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 md:mt-[42px] lg:grid-cols-4">
          {/* One line behind all the steps; each number's white ring breaks it. */}
          <span aria-hidden="true" className="absolute inset-x-0 top-6 hidden h-px bg-ink-line lg:block" />
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-brand text-base font-bold text-white">
                {toBengaliDigits(i + 1)}
              </span>
              <h3 className="mt-[21px] text-[19px] font-bold leading-[1.4] text-ink">{s.title}</h3>
              <p className="mt-[5px] text-base leading-6 text-ink-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <InfoFormSection title="আপনার লেখা জমা দিন" intro="মৌলিক ও অপ্রকাশিত লেখা গ্রহণযোগ্য।" email={email}>
        <InfoForm
          id="submit-form"
          to={email}
          subject="লেখা জমা"
          fields={[
            { name: "name", label: "লেখকের নাম", required: true, half: true, autoComplete: "name" },
            { name: "email", label: "ইমেইল", type: "email", required: true, half: true, autoComplete: "email" },
            { name: "kind", label: "লেখার ধরন", type: "select", half: true, options: KINDS.map((k) => ({ label: k.title })) },
            { name: "link", label: "লেখার লিংক (গুগল ডক/ড্রাইভ)", type: "url", half: true },
            { name: "title", label: "প্রস্তাবিত শিরোনাম", required: true },
            { name: "summary", label: "সারসংক্ষেপ (১৫০ শব্দের মধ্যে)", type: "textarea", required: true },
          ]}
        />
      </InfoFormSection>

      {/* FAQ */}
      <section className={`${INFO_CONTAINER} grid gap-10 py-16 md:grid-cols-[315px_1fr] md:gap-16 md:py-24`}>
        <h2 className={`${INFO_H2} md:text-[37px]`}>প্রায়ই জিজ্ঞাসিত প্রশ্ন</h2>
        <div className="border-t border-ink-line">
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0} className="group border-b border-ink-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[17px] font-bold leading-7 text-ink md:text-[19px] [&::-webkit-details-marker]:hidden">
                {f.q}
                <PlusIcon
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-brand transition-transform duration-200 group-open:rotate-45"
                />
              </summary>
              <p className="-mt-px pb-[25px] text-[15px] leading-[26px] text-ink-muted md:text-[16.5px]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <InfoMoreLinks current={ROUTES.SUBMIT} />
    </div>
  );
}
