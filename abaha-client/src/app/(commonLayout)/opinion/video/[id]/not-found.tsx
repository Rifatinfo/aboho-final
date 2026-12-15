import { DetailNotFound } from "@/components/shared/DetailNotFound";

export default function VideoOpinionNotFound() {
  return <DetailNotFound title="ভিডিওটি খুঁজে পাওয়া যায়নি" backHref="/opinion?tab=video" backLabel="ভিডিও মতামতে ফিরুন" />;
}
