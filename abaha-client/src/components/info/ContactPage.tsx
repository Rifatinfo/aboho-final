import { MailIcon, MapPinIcon, PenLineIcon, PhoneIcon, type LucideIcon } from "lucide-react";
import { InfoForm, type FormOption } from "@/components/info/InfoForm";
import { InfoFormSection, InfoHero, InfoMoreLinks, INFO_CONTAINER, INFO_H2, LATIN_TEXT } from "@/components/info/InfoPage";
import { ROUTES } from "@/constants/routes";

const NEWSROOM_EMAIL = "news@aboho.net";
const CORRECTIONS_EMAIL = "corrections@aboho.net";
/** Shown until a phone number is saved in CMS › Settings › Contact. */
const DEFAULT_PHONE = "+৮৮০ ১৭০০-০০০০০০";

/** tel: links need ASCII digits: "+৮৮০ ১৭০০" → "+8801700". */
const telHref = (phone: string) => `tel:${phone.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/[^\d+]/g, "")}`;

type Card = { icon: LucideIcon; label: string; value: string; href?: string; latin?: boolean; note: string };

/** The যোগাযোগ page linked from the footer. Email, phone and address come from CMS › Settings › Contact. */
export function ContactPage({ contact }: { contact: { email: string; address: string; phone?: string } }) {
  const phone = contact.phone?.trim() || DEFAULT_PHONE;
  const cards: Card[] = [
    { icon: MailIcon, label: "সাধারণ জিজ্ঞাসা", value: contact.email, href: `mailto:${contact.email}`, latin: true, note: "২৪ ঘণ্টার মধ্যে উত্তর" },
    { icon: PenLineIcon, label: "নিউজরুম", value: NEWSROOM_EMAIL, href: `mailto:${NEWSROOM_EMAIL}`, latin: true, note: "খবরের তথ্য ও টিপস" },
    { icon: PhoneIcon, label: "ফোন", value: phone, href: telHref(phone), note: "রবি–বৃহস্পতি, সকাল ১০টা–সন্ধ্যা ৬টা" },
    { icon: MapPinIcon, label: "ঠিকানা", value: contact.address, note: "দর্শনার্থীদের আগে থেকে সময় নিতে অনুরোধ" },
  ];
  const topics: FormOption[] = [
    { label: "সাধারণ জিজ্ঞাসা", email: contact.email },
    { label: "খবরের তথ্য ও টিপস", email: NEWSROOM_EMAIL },
    { label: "সংশোধনের অনুরোধ", email: CORRECTIONS_EMAIL },
    { label: "বিজ্ঞাপন", email: contact.email },
    { label: "অন্যান্য", email: contact.email },
  ];

  return (
    <div className="w-full bg-white">
      <InfoHero
        title="যোগাযোগ"
        image="/assets/Footer_img/5.jpg"
        description="সংবাদের তথ্য, প্রতিক্রিয়া, সংশোধন বা অংশীদারত্ব — যেকোনো প্রয়োজনে আমরা শুনতে প্রস্তুত।"
      />

      {/* Direct contact */}
      <section className={`${INFO_CONTAINER} pb-16 pt-14 md:pb-20 md:pt-[79px]`}>
        <h2 className={`${INFO_H2} md:text-[34px]`}>সরাসরি যোগাযোগ</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 md:mt-[43px] lg:grid-cols-4">
          {cards.map(({ icon: Icon, label, value, href, latin, note }) => (
            <li key={label} className="flex flex-col border lg:min-h-[240px] border-ink-line bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <p className="mt-[15px] text-[15px] text-ink-muted">{label}</p>
              <p className={`mt-0.5 text-[17px] leading-[25px] text-ink ${latin ? `${LATIN_TEXT} font-semibold` : "font-bold"}`}>
                {href ? (
                  <a href={href} className="transition-colors duration-150 hover:text-brand">
                    {value}
                  </a>
                ) : (
                  value
                )}
              </p>
              <p className="mt-auto pt-2 text-[13px] text-ink-muted">{note}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Write to us */}
      <InfoFormSection title="আমাদের লিখুন" intro="ফর্মটি পূরণ করুন, সংশ্লিষ্ট বিভাগ দ্রুত আপনার সঙ্গে যোগাযোগ করবে।" email={contact.email}>
        <InfoForm
          id="contact-form"
          to={contact.email}
          subject="সাধারণ জিজ্ঞাসা"
          fields={[
            { name: "name", label: "আপনার নাম", required: true, half: true, autoComplete: "name" },
            { name: "email", label: "ইমেইল", type: "email", required: true, half: true, autoComplete: "email" },
            { name: "topic", label: "বিষয়", type: "select", options: topics },
            { name: "message", label: "বার্তা", type: "textarea", required: true },
          ]}
        />
      </InfoFormSection>

      <InfoMoreLinks current={ROUTES.CONTACT} />
    </div>
  );
}
