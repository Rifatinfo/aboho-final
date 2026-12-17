import type { Metadata } from "next";
import { EditorialPolicyPage } from "@/components/info/EditorialPolicyPage";

export const metadata: Metadata = {
  title: "সম্পাদকীয় নীতি",
  description: "আবহের প্রতিটি প্রতিবেদন যে নীতিমালা মেনে তৈরি ও প্রকাশিত হয় — পাঠকের আস্থার জন্য আমাদের অঙ্গীকার।",
};

export default function Page() {
  return <EditorialPolicyPage />;
}
