import Link from 'next/link';

type DetailNotFoundProps = {
  title?: string;
  backHref: string;
  backLabel: string;
};

/** Shared body for every section's `[id]/not-found.tsx`. */
export function DetailNotFound({ title = 'লেখাটি খুঁজে পাওয়া যায়নি', backHref, backLabel }: DetailNotFoundProps) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-[1105px] flex-col items-center justify-center px-5 py-24 text-center">
      <p className="font-display text-6xl font-black text-brand/20">৪০৪</p>
      <h1 className="mt-4 font-display text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-3 text-ink-muted">লিংকটি ভুল হতে পারে, অথবা লেখাটি সরিয়ে নেওয়া হয়েছে।</p>
      <Link
        href={backHref}
        className="mt-7 inline-block bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-dark"
      >
        {backLabel}
      </Link>
    </div>
  );
}
