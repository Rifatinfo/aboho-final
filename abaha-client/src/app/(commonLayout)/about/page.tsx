import type { Metadata } from "next";
import { AboutPage } from "@/components/about/AboutPage";

export const metadata: Metadata = {
  title: "তথ্য",
  description: "আবহ একটি স্বাধীন ডিজিটাল গণমাধ্যম। খবরের পেছনের খবর, প্রেক্ষাপট আর বিশ্লেষণ — লেখা, ভিডিও আর ছবিতে, বহুমাত্রিক দৃষ্টিকোণ থেকে।",
};

export default function Page() {
  return <AboutPage />;
}
