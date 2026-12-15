import { DetailNotFound } from "@/components/shared/DetailNotFound";

export default function PhotoNotFound() {
  return <DetailNotFound title="ছবিটি খুঁজে পাওয়া যায়নি" backHref="/photo" backLabel="ছবি পাতায় ফিরুন" />;
}
