import Image from "next/image";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded bg-white">
            <Image src="/assets/site-logo.png" alt="" width={53} height={21} className="h-auto w-8" />
          </span>
          <span className="font-bn text-xl font-bold">আবহ</span>
        </div>
        <div className="max-w-md">
          <p className="font-bn text-[34px] font-bold leading-tight">বহুমাত্রিক দৃষ্টিকোণ</p>
          <p className="mt-4 text-[15px] leading-relaxed text-[#b7c6cb]">
            Write, place and publish every story on the site from one desk: choose the page, the section and the slot, preview it in the
            site&apos;s own design, then publish or schedule it.
          </p>
        </div>
        {/* A quiet schematic of a page's sections: the console's working metaphor. */}
        <div aria-hidden="true" className="grid max-w-md grid-cols-6 gap-1.5 opacity-80">
          <div className="col-span-6 h-14 rounded-sm bg-white/15" />
          <div className="col-span-4 h-20 rounded-sm bg-white/10" />
          <div className="col-span-2 grid gap-1.5">
            <div className="rounded-sm bg-white/10" />
            <div className="rounded-sm bg-focus/60" />
          </div>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-8 rounded-sm bg-white/[0.07]" />
          ))}
        </div>
      </aside>
      <main className="flex items-center justify-center bg-paper px-5 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
