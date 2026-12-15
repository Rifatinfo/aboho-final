import { DetailNotFound } from "@/components/shared/DetailNotFound";

export default function AuthorNotFound() {
  return <DetailNotFound title="লেখক খুঁজে পাওয়া যায়নি" backHref="/opinion" backLabel="সম্পাদকীয় পাতায় ফিরুন" />;
}
