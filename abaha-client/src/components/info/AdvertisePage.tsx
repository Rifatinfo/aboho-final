import { CheckIcon } from "lucide-react";
import { InfoForm, PickOption } from "@/components/info/InfoForm";
import { InfoFormSection, InfoHero, InfoMoreLinks, InfoStatsBand, INFO_CONTAINER, INFO_H2 } from "@/components/info/InfoPage";
import { ROUTES } from "@/constants/routes";

const STATS = [
  { value: "২০ লাখ+", label: "মাসিক পাঠক" },
  { value: "৬৮%", label: "১৮–৩৪ বছর বয়সী" },
  { value: "৪.২ মি.", label: "গড় পাঠ সময়" },
  { value: "৯ লাখ+", label: "সোশ্যাল অনুসারী" },
];

const PACKAGES = [
  {
    name: "ডিসপ্লে",
    price: "৳২৫,০০০",
    per: "সপ্তাহ",
    features: ["হোমপেজ ও বিভাগ পাতায় ব্যানার", "৫ লাখ ইমপ্রেশন নিশ্চিত", "সাপ্তাহিক পারফরম্যান্স রিপোর্ট"],
  },
  {
    name: "ব্র্যান্ডেড স্টোরি",
    price: "৳৮০,০০০",
    per: "স্টোরি",
    popular: true,
    features: ["আমাদের স্টুডিওতে তৈরি ফিচার বা ভিডিও", "সোশ্যাল মিডিয়ায় প্রচার", "“স্পনসরড” হিসেবে স্বচ্ছ চিহ্নিতকরণ", "বিস্তারিত অডিয়েন্স অ্যানালিটিক্স"],
  },
  {
    name: "পডকাস্ট স্পনসর",
    price: "৳৪৫,০০০",
    per: "মাস",
    features: ["প্রতি পর্বে স্পনসর উল্লেখ", "পর্ব বিবরণে লিংক", "মাসিক শ্রোতা রিপোর্ট"],
  },
];

const FORM_ID = "advertise-form";

/** The বিজ্ঞাপন দিন page linked from the footer. */
export function AdvertisePage({ email }: { email: string }) {
  return (
    <div className="w-full bg-white">
      <InfoHero
        title="বিজ্ঞাপন দিন"
        image="/assets/Footer_img/13.jpg"
        description="সচেতন, শিক্ষিত ও প্রভাবশালী পাঠকের কাছে পৌঁছান — বিশ্বাসযোগ্য একটি প্ল্যাটফর্মে আপনার ব্র্যান্ডের কথা বলুন।"
      />

      <InfoStatsBand items={STATS} />

      {/* Packages */}
      <section className="bg-surface pt-16 md:pt-[94px]">
        <div className={INFO_CONTAINER}>
          <div className="text-center">
            <h2 className={`${INFO_H2} md:text-[36px]`}>বিজ্ঞাপন প্যাকেজ</h2>
            <p className="mt-2 text-base text-ink-muted md:mt-[13px] md:text-[18px]">
              আপনার লক্ষ্য অনুযায়ী প্যাকেজ বেছে নিন, অথবা কাস্টম পরিকল্পনার জন্য যোগাযোগ করুন।
            </p>
          </div>
          <ul className="mt-10 grid items-start gap-6 md:mt-[42px] lg:grid-cols-3">
            {PACKAGES.map((p, i) => {
              const dark = Boolean(p.popular);
              return (
                <li
                  key={p.name}
                  className={`relative flex flex-col p-8 ${dark ? "bg-brand-dark text-white lg:-mt-4 lg:pb-12 lg:pt-12" : "border border-ink-line bg-white"}`}
                >
                  {dark && (
                    <span className="absolute right-6 top-6 rounded-full bg-[#1ba7bd] px-3 text-[12px] font-bold leading-[22px] text-white">
                      সবচেয়ে জনপ্রিয়
                    </span>
                  )}
                  <h3 className={`text-[20px] font-bold leading-7 ${dark ? "text-brand-tint" : "text-brand"}`}>{p.name}</h3>
                  <p className="mt-[18px] flex items-baseline gap-2">
                    <span className={`font-display text-[34px] font-extrabold leading-10 ${dark ? "text-white" : "text-ink"}`}>{p.price}</span>
                    <span className={`text-[14px] ${dark ? "text-white/70" : "text-ink-muted"}`}>/ {p.per}</span>
                  </p>
                  <ul className={`mt-[22px] space-y-[10.5px] border-t pt-[21px] ${dark ? "border-white/15" : "border-ink-line"}`}>
                    {p.features.map((f) => (
                      <li key={f} className={`flex items-center gap-3 text-[15px] leading-6 ${dark ? "text-white/90" : "text-ink"}`}>
                        <CheckIcon aria-hidden="true" className={`h-4 w-4 shrink-0 ${dark ? "text-brand-tint" : "text-brand"}`} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <PickOption
                    selectId={`${FORM_ID}-package`}
                    index={i}
                    className={`mt-8 h-12 w-full text-[15px] font-bold transition-colors duration-150 ${
                      dark ? "bg-white text-brand hover:bg-brand-soft" : "border border-brand text-brand hover:bg-brand hover:text-white"
                    }`}
                  >
                    প্যাকেজটি বেছে নিন
                  </PickOption>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <InfoFormSection
        title="বিজ্ঞাপনের জন্য যোগাযোগ"
        intro="আমাদের বিজ্ঞাপন দল এক কার্যদিবসের মধ্যে আপনার সঙ্গে যোগাযোগ করবে।"
        email={email}
        className="bg-surface pb-16 pt-20 md:pb-24 md:pt-[142px]"
      >
        <InfoForm
          id={FORM_ID}
          to={email}
          subject="বিজ্ঞাপন"
          fields={[
            { name: "name", label: "আপনার নাম", required: true, half: true, autoComplete: "name" },
            { name: "org", label: "প্রতিষ্ঠান / ব্র্যান্ড", required: true, half: true, autoComplete: "organization" },
            { name: "email", label: "ইমেইল", type: "email", required: true, half: true, autoComplete: "email" },
            { name: "phone", label: "ফোন", type: "tel", half: true, autoComplete: "tel" },
            {
              name: "package",
              label: "আগ্রহী প্যাকেজ",
              type: "select",
              options: [...PACKAGES.map((p) => ({ label: p.name })), { label: "কাস্টম পরিকল্পনা" }],
            },
            { name: "details", label: "ক্যাম্পেইন সম্পর্কে বিস্তারিত", type: "textarea" },
          ]}
        />
      </InfoFormSection>

      <InfoMoreLinks current={ROUTES.ADVERTISE} />
    </div>
  );
}
