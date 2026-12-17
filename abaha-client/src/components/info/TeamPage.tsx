import { InfoHero, InfoMoreLinks, InfoQuote, InfoStatsBand, INFO_CONTAINER, INFO_H2 } from "@/components/info/InfoPage";
import { ROUTES } from "@/constants/routes";

const IMG = "/assets/Footer_img";

const EDITOR = {
  name: "আরিফুর রহমান",
  role: "সম্পাদক ও প্রকাশক",
  bio: "তিন দশকের সাংবাদিকতার অভিজ্ঞতা। এর আগে জাতীয় দৈনিকে নির্বাহী সম্পাদক ছিলেন।",
  image: `${IMG}/7.jpg`,
};

const MEMBERS = [
  { name: "নুসরাত জাহান", role: "বার্তা সম্পাদক", bio: "অনুসন্ধানী সাংবাদিকতায় একাধিক আন্তর্জাতিক পুরস্কারপ্রাপ্ত।", image: `${IMG}/8.jpg` },
  { name: "সেলিনা আক্তার", role: "প্রধান, ফ্যাক্টচেক ডেস্ক", bio: "আইএফসিএন স্বীকৃত ফ্যাক্টচেকার, তথ্য যাচাই প্রশিক্ষক।", image: `${IMG}/9.jpg` },
  { name: "রাশেদ করিম", role: "প্রধান, ভিডিও", bio: "মাইক্রো-ডকুমেন্টারি নির্মাতা, উপকূল ও প্রকৃতি নিয়ে কাজ করেন।", image: `${IMG}/10.jpg` },
  { name: "মেহেদী হাসান", role: "আলোকচিত্র সম্পাদক", bio: "ছবির গল্পে মানুষের জীবন ধরেন, দেশ-বিদেশে প্রদর্শনী।", image: `${IMG}/11.jpg` },
];

const STATS = [
  { value: "৪৮", label: "সাংবাদিক ও সম্পাদক" },
  { value: "১২", label: "ভিডিও নির্মাতা" },
  { value: "৬৪", label: "জেলা প্রতিনিধি" },
  { value: "৪২%", label: "নারী কর্মী" },
];

/** The আমাদের টিম page linked from the footer. */
export function TeamPage() {
  return (
    <div className="w-full bg-white">
      <InfoHero
        title="আমাদের টিম"
        image={`${IMG}/6.jpg`}
        description="সাংবাদিক, সম্পাদক, ভিডিও নির্মাতা, আলোকচিত্রী ও ডেটা বিশ্লেষক — যাঁদের হাতে তৈরি হয় আবহ।"
      />

      {/* Editorial leadership */}
      <section className={`${INFO_CONTAINER} py-16 md:pb-[92px] md:pt-[95px]`}>
        <h2 className={`${INFO_H2} md:text-[35px]`}>সম্পাদকীয় নেতৃত্ব</h2>
        <p className="mt-2 text-base text-ink-muted md:mt-[14px] md:text-[17.7px]">অভিজ্ঞতা আর নতুন ভাবনার মেলবন্ধনে গড়া আমাদের নেতৃত্ব।</p>

        <article className="mt-10 grid md:mt-[42px] md:grid-cols-[460px_1fr]">
          <img src={EDITOR.image} alt={EDITOR.name} className="aspect-square w-full object-cover" />
          <div className="flex flex-col justify-center bg-brand-dark p-8 md:px-12">
            <p className="text-[14px] font-bold text-brand-tint">{EDITOR.role}</p>
            <h3 className="mt-1 font-display text-[30px] font-extrabold leading-[1.3] text-white md:text-[36px]">{EDITOR.name}</h3>
            <p className="mt-3 max-w-[450px] text-base leading-[1.75] text-white/80 md:text-[17px] md:leading-[27px]">{EDITOR.bio}</p>
          </div>
        </article>

        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {MEMBERS.map((m) => (
            <li key={m.name}>
              <img src={m.image} alt={m.name} loading="lazy" className="aspect-[4/5] w-full object-cover" />
              <h3 className="mt-4 text-[19px] font-bold leading-[1.4] text-ink">{m.name}</h3>
              <p className="text-[14px] font-bold leading-5 text-brand">{m.role}</p>
              <p className="mt-1.5 text-[15px] leading-[26px] text-ink-muted">{m.bio}</p>
            </li>
          ))}
        </ul>
      </section>

      <InfoStatsBand items={STATS} />

      <InfoQuote
        quote="আমাদের টিমের সবচেয়ে বড় শক্তি কৌতূহল — প্রতিটি “কেন” এর উত্তর খুঁজে বের করার জেদ।"
        name="নুসরাত জাহান"
        role="বার্তা সম্পাদক"
      />

      <InfoMoreLinks current={ROUTES.TEAM} />
    </div>
  );
}
