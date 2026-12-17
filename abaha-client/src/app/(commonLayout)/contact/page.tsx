import type { Metadata } from "next";
import { ContactPage } from "@/components/info/ContactPage";
import { loadSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "যোগাযোগ",
  description: "সংবাদের তথ্য, প্রতিক্রিয়া, সংশোধন বা অংশীদারত্ব — যেকোনো প্রয়োজনে আমরা শুনতে প্রস্তুত।",
};

export default async function Page() {
  const { contact } = await loadSiteData();
  return <ContactPage contact={contact} />;
}
