import type { Metadata } from "next";
import { TeamPage } from "@/components/info/TeamPage";

export const metadata: Metadata = {
  title: "আমাদের টিম",
  description: "সাংবাদিক, সম্পাদক, ভিডিও নির্মাতা, আলোকচিত্রী ও ডেটা বিশ্লেষক — যাঁদের হাতে তৈরি হয় আবহ।",
};

export default function Page() {
  return <TeamPage />;
}
