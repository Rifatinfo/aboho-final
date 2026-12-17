import type { Metadata } from "next";
import { SubmitPage } from "@/components/info/SubmitPage";
import { loadSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "লেখা পাঠান",
  description: "আপনার কাছে কি এমন গল্প, বিশ্লেষণ বা ছবি আছে যা মানুষের জানা দরকার? আবহে প্রকাশের জন্য পাঠান।",
};

export default async function Page() {
  const { contact } = await loadSiteData();
  return <SubmitPage email={contact.email} />;
}
