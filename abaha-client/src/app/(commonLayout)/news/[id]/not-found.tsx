import Link from "next/link";

export default function ArticleNotFound() {
  return (
    <div className="mx-auto max-w-[1105px] px-5 py-24 text-center">
      <h1 className="text-3xl font-bold">লেখাটি খুঁজে পাওয়া যায়নি</h1>
      <p className="mt-3 text-ink-muted">লিংকটি ভুল হতে পারে, অথবা লেখাটি সরিয়ে নেওয়া হয়েছে।</p>
      <Link href="/news" className="mt-6 inline-block bg-brand px-5 py-2.5 text-white hover:bg-brand-dark">তথ্য পাতায় ফিরুন</Link>
    </div>
  );
}
