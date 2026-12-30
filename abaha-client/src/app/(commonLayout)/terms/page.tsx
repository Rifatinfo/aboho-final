import type { Metadata } from "next";
import { TermsPage, TERMS_DESCRIPTION } from "@/components/info/TermsPage";

export const metadata: Metadata = {
  title: "ব্যবহারের শর্তাবলি",
  description: TERMS_DESCRIPTION,
};

export default function Page() {
  return <TermsPage />;
}
