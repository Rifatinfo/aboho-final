import type { Metadata } from "next";
import { CareersPage } from "@/components/info/CareersPage";
import { loadSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "ক্যারিয়ার",
  description: "সাংবাদিকতা দিয়ে পরিবর্তন আনতে চান? আবহের নিউজরুমে যোগ দিন — যেখানে কৌতূহলই সবচেয়ে বড় যোগ্যতা।",
};

export default async function Page() {
  const { contact } = await loadSiteData();
  return <CareersPage email={contact.email} />;
}
