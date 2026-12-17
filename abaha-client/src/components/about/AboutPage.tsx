import { EyeIcon, ScaleIcon, SearchCheckIcon, ShieldCheckIcon } from "lucide-react";
import { InfoHero, InfoIconCards, InfoMoreLinks, InfoQuote, INFO_CONTAINER, INFO_H2, type IconCard } from "@/components/info/InfoPage";
import { ROUTES } from "@/constants/routes";

const IMG = {
  hero: "/assets/Footer_img/2.jpg",
  why: "/assets/Footer_img/1.jpg",
  studio: "/assets/Footer_img/3.jpg",
};

const VALUES: IconCard[] = [
  { icon: ShieldCheckIcon, title: "স্বাধীনতা", text: "কোনো রাজনৈতিক দল বা বাণিজ্যিক গোষ্ঠীর প্রভাবমুক্ত সম্পাদকীয় সিদ্ধান্ত।" },
  { icon: SearchCheckIcon, title: "যাচাই", text: "প্রতিটি তথ্য অন্তত দুটি স্বাধীন উৎসে মিলিয়ে তবেই প্রকাশ।" },
  { icon: ScaleIcon, title: "ভারসাম্য", text: "প্রতিটি পক্ষের বক্তব্য শোনা ও ন্যায্যভাবে তুলে ধরা।" },
  { icon: EyeIcon, title: "স্বচ্ছতা", text: "ভুল হলে প্রকাশ্যে সংশোধন, উৎস ও পদ্ধতি সম্পর্কে খোলামেলা।" },
];

const CONTAINER = INFO_CONTAINER;
const H2 = INFO_H2;

/** A 4:3 photo with the accent corner bracket (96px, 4px stroke) offset 16px behind one bottom corner. */
function FramedImage({ src, alt, corner }: { src: string; alt: string; corner: "right" | "left" }) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className={
          corner === "right"
            ? "absolute -bottom-4 -right-4 h-24 w-24 border-b-4 border-r-4 border-[#1ba7bd]"
            : "absolute -bottom-4 -left-4 h-24 w-24 border-b-4 border-l-4 border-[#1ba7bd]"
        }
      />
      <img src={src} alt={alt} loading="lazy" className="relative aspect-[4/3] w-full object-cover" />
    </div>
  );
}

/** The তথ্য (about আবহ) page linked from the footer. */
export function AboutPage() {
  return (
    <div className="w-full bg-white">
      <InfoHero
        title="তথ্য"
        image={IMG.hero}
        description="আবহ একটি স্বাধীন ডিজিটাল গণমাধ্যম। খবরের পেছনের খবর, প্রেক্ষাপট আর বিশ্লেষণ — লেখা, ভিডিও আর ছবিতে, বহুমাত্রিক দৃষ্টিকোণ থেকে।"
      />

      {/* Why we exist */}
      <section className={`${CONTAINER} grid items-center gap-12 py-16 md:grid-cols-2 md:gap-16 md:py-24`}>
        <FramedImage src={IMG.why} alt="মনিটরে ভিডিও যাচাই করছেন আবহের একজন সাংবাদিক" corner="right" />
        <div>
          <h2 className={`${H2} md:text-[37px]`}>আমরা কেন আছি</h2>
          <div className="mt-6 space-y-[15px] text-base leading-[1.8] text-ink md:max-w-[500px] md:text-[17px] md:leading-8">
            <p>
              দ্রুততার দৌড়ে প্রায়ই হারিয়ে যায় প্রেক্ষাপট। আবহ জন্ম নিয়েছে সেই শূন্যতা পূরণের জন্য — যেখানে শিরোনামের চেয়ে গুরুত্বপূর্ণ হলো বোঝা, আর
              গতির চেয়ে বড় হলো নির্ভুলতা।
            </p>
            <p>
              আমরা বিশ্বাস করি, তথ্যসমৃদ্ধ নাগরিকই একটি সুস্থ গণতন্ত্রের ভিত্তি। তাই প্রতিটি গল্প আমরা যাচাই করি, ব্যাখ্যা করি, আর পাঠকের হাতে তুলে দিই
              সিদ্ধান্ত নেওয়ার উপকরণ।
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-surface py-16 md:pb-24 md:pt-[94px]">
        <div className={CONTAINER}>
          <h2 className={`${H2} md:text-[36px]`}>যে মূল্যবোধে চলি</h2>
          <p className="mt-2 text-base text-ink-muted md:mt-[13px] md:text-[17.7px]">চারটি নীতি আমাদের প্রতিটি সম্পাদকীয় সিদ্ধান্তের ভিত্তি।</p>
          <InfoIconCards items={VALUES} className="mt-10 md:mt-[42px]" />
        </div>
      </section>

      {/* Studio */}
      <section className={`${CONTAINER} grid items-center gap-12 py-16 md:grid-cols-2 md:gap-16 md:pb-[95px] md:pt-24`}>
        <div>
          <h2 className={`${H2} md:text-[37px]`}>লেখা থেকে স্ক্রিন</h2>
          <div className="mt-6 space-y-[18px] text-base leading-[1.8] text-ink md:text-[17.5px] md:leading-[30px]">
            <p>
              আমাদের নিজস্ব স্টুডিওতে তৈরি হয় মাইক্রো-ডকুমেন্টারি, এক্সপ্লেইনার আর পডকাস্ট। জটিল বিষয়কে সহজ ভাষায়, দৃশ্যের মাধ্যমে বোঝানোই আমাদের লক্ষ্য।
            </p>
            <p>প্রতি সপ্তাহে ২০টির বেশি ভিডিও প্রতিবেদন প্রকাশ করে আমাদের ভিডিও ডেস্ক।</p>
          </div>
        </div>
        <FramedImage src={IMG.studio} alt="আবহের স্টুডিওতে পডকাস্ট রেকর্ডিং" corner="left" />
      </section>

      {/* Quote */}
      <InfoQuote
        quote="আমরা পাঠককে বলি না কী ভাবতে হবে — আমরা দেখাই কীভাবে ভাবার মতো তথ্য পাওয়া যায়।"
        name="আরিফুর রহমান"
        role="সম্পাদক ও প্রকাশক"
      />

      <InfoMoreLinks current={ROUTES.ABOUT} />
    </div>
  );
}
