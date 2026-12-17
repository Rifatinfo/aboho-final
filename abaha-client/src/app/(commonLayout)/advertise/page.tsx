import type { Metadata } from "next";
import { AdvertisePage } from "@/components/info/AdvertisePage";
import { loadSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "বিজ্ঞাপন দিন",
  description: "সচেতন, শিক্ষিত ও প্রভাবশালী পাঠকের কাছে পৌঁছান — বিশ্বাসযোগ্য একটি প্ল্যাটফর্মে আপনার ব্র্যান্ডের কথা বলুন।",
};

export default async function Page() {
  const { contact } = await loadSiteData();
  return <AdvertisePage email={contact.email} />;
}
