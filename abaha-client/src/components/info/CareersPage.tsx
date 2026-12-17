import { ArrowRightIcon, BookOpenIcon, BriefcaseIcon, ClockIcon, HeartIcon, MapPinIcon, TargetIcon } from "lucide-react";
import { InfoForm, PickOption } from "@/components/info/InfoForm";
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

const PERKS: IconCard[] = [
  { icon: TargetIcon, title: "অর্থবহ কাজ", text: "আপনার প্রতিবেদন লাখো মানুষের কাছে পৌঁছাবে, নীতি-আলোচনায় প্রভাব ফেলবে।" },
  { icon: BookOpenIcon, title: "শেখার সুযোগ", text: "বার্ষিক প্রশিক্ষণ বাজেট, আন্তর্জাতিক ফেলোশিপে সহায়তা।" },
  { icon: ClockIcon, title: "নমনীয় সময়", text: "হাইব্রিড কাজের ব্যবস্থা ও বছরে ২৪ দিনের ছুটি।" },
  { icon: HeartIcon, title: "যত্ন", text: "স্বাস্থ্যবীমা, মানসিক স্বাস্থ্য সহায়তা ও মাতৃত্ব-পিতৃত্বকালীন ছুটি।" },
];

const JOBS = [
  { desk: "নিউজরুম", title: "সহ-সম্পাদক (ডিজিটাল)", text: "দৈনিক সংবাদ সম্পাদনা, শিরোনাম ও এসইও অপটিমাইজেশন।", type: "পূর্ণকালীন", place: "ঢাকা" },
  { desk: "ভিডিও", title: "ভিডিও এডিটর", text: "মাইক্রো-ডকু ও এক্সপ্লেইনার সম্পাদনা, মোশন গ্রাফিক্সে দক্ষতা।", type: "পূর্ণকালীন", place: "ঢাকা" },
  { desk: "ফ্যাক্ট বিশ্লেষণ", title: "ডেটা রিপোর্টার", text: "উন্মুক্ত তথ্য বিশ্লেষণ ও ভিজ্যুয়ালাইজেশনে গল্প তৈরি।", type: "পূর্ণকালীন", place: "হাইব্রিড" },
  { desk: "মাঠ প্রতিবেদন", title: "জেলা প্রতিনিধি", text: "নিজ জেলার খবর, ছবি ও ভিডিও সংগ্রহ।", type: "চুক্তিভিত্তিক", place: "বিভিন্ন জেলা" },
  { desk: "ফ্যাক্টচেক", title: "ইন্টার্ন, ফ্যাক্টচেক", text: "৬ মাসের হাতে-কলমে প্রশিক্ষণসহ ইন্টার্নশিপ।", type: "ইন্টার্নশিপ", place: "ঢাকা" },
];

const FORM_ID = "careers-form";

/** The ক্যারিয়ার page linked from the footer. */
export function CareersPage({ email }: { email: string }) {
  return (
    <div className="w-full bg-white">
      <InfoHero
        title="ক্যারিয়ার"
        image="/assets/Footer_img/14.jpg"
        descriptionWidth="max-w-[700px]"
        description="সাংবাদিকতা দিয়ে পরিবর্তন আনতে চান? আবহের নিউজরুমে যোগ দিন — যেখানে কৌতূহলই সবচেয়ে বড় যোগ্যতা।"
      />

      {/* Why work here */}
      <section className="bg-surface py-16 md:pb-24 md:pt-[94px]">
        <div className={INFO_CONTAINER}>
          <h2 className={`${INFO_H2} md:text-[36px]`}>কেন আবহে কাজ করবেন</h2>
          <InfoIconCards items={PERKS} className="mt-10 md:mt-[42px]" />
        </div>
      </section>

      {/* Open positions */}
      <section className={`${INFO_CONTAINER} py-16 md:pb-24 md:pt-[94px]`}>
        <h2 className={`${INFO_H2} md:text-[36px]`}>খোলা পদ</h2>
        <p className="mt-2 text-base text-ink-muted md:mt-[13px] md:text-[17px]">আবেদনের শেষ তারিখ: ৩০ নভেম্বর ২০২৬</p>
        <ul className="mt-10 border-t border-ink-line md:mt-[43px]">
          {JOBS.map((j, i) => (
            <li
              key={j.title}
              className="grid grid-cols-[1fr_40px] items-center gap-x-6 gap-y-2 border-b border-ink-line py-5 md:min-h-[97px] md:grid-cols-[439px_1fr_190px_40px] md:gap-x-[30px] md:py-0"
            >
              <div>
                <p className="text-[13px] font-bold leading-4 text-brand">{j.desk}</p>
                <h3 className="mt-0.5 text-[20px] font-bold leading-7 text-ink">{j.title}</h3>
              </div>
              <p className="col-span-2 text-[15px] leading-6 text-ink-muted md:col-span-1">{j.text}</p>
              <div className="col-span-2 flex gap-4 text-[14px] leading-[26px] text-ink-muted md:col-span-1 md:block">
                <p className="flex items-center gap-2">
                  <BriefcaseIcon aria-hidden="true" className="h-3.5 w-3.5" />
                  {j.type}
                </p>
                <p className="flex items-center gap-2">
                  <MapPinIcon aria-hidden="true" className="h-3.5 w-3.5" />
                  {j.place}
                </p>
              </div>
              <PickOption
                selectId={`${FORM_ID}-position`}
                index={i}
                label={`${j.title} পদে আবেদন করুন`}
                className="col-start-2 row-start-1 flex h-10 w-10 items-center justify-center rounded-full border border-ink-line text-brand transition-colors duration-150 hover:border-brand hover:bg-brand hover:text-white md:col-start-auto md:row-start-auto"
              >
                <ArrowRightIcon aria-hidden="true" className="h-4 w-4" />
              </PickOption>
            </li>
          ))}
        </ul>
      </section>

      <InfoFormSection title="আবেদন করুন" intro="আপনার সিভি ও কাজের নমুনার লিংক পাঠান।" email={email}>
        <InfoForm
          id={FORM_ID}
          to={email}
          subject="চাকরির আবেদন"
          fields={[
            { name: "name", label: "পূর্ণ নাম", required: true, half: true, autoComplete: "name" },
            { name: "email", label: "ইমেইল", type: "email", required: true, half: true, autoComplete: "email" },
            { name: "position", label: "পদ", type: "select", half: true, options: JOBS.map((j) => ({ label: j.title })) },
            { name: "cv", label: "সিভি / পোর্টফোলিও লিংক", type: "url", required: true, half: true },
            { name: "why", label: "কেন আবহে কাজ করতে চান", type: "textarea" },
          ]}
        />
      </InfoFormSection>

      <InfoMoreLinks current={ROUTES.CAREERS} />
    </div>
  );
}
