import Image from "next/image";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel: the আবহ artwork fills the whole left side. The background is
          the artwork's own teal, so any edge the crop leaves blends in. */}
      <aside className="relative hidden overflow-hidden bg-[#014b64] lg:block">
        <Image
          src="/assets/abaha-login.webp"
          alt="আবহ"
          fill
          sizes="(min-width: 1024px) 48vw, 1px"
          loading="eager"
          fetchPriority="high"
          className="object-cover"
        />
      </aside>
      <main className="flex items-center justify-center bg-paper px-5 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
