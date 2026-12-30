import type { Metadata } from "next";
import { PrivacyPage, PRIVACY_DESCRIPTION } from "@/components/info/PrivacyPage";

export const metadata: Metadata = {
  title: "গোপনীয়তা নীতি",
  description: PRIVACY_DESCRIPTION,
};

export default function Page() {
  return <PrivacyPage />;
}
