export default function NewsDetailLoading() {
  return (
    <div
      role="status"
      aria-label="তথ্য লোড হচ্ছে"
      className="mx-auto max-w-[1105px] px-5 pb-16 pt-8"
    >
      <span className="sr-only">তথ্য লোড হচ্ছে…</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="h-4 w-40 bg-canvas" />
        <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0">
            <div className="h-4 w-24 bg-canvas" />
            <div className="mt-3 h-24 bg-canvas" />
            <div className="mt-4 h-12 bg-canvas" />
            <div className="mt-6 h-20 border-y border-line bg-canvas" />
            <div className="mt-6 aspect-video bg-canvas" />
          </div>
          <div className="hidden h-96 bg-canvas lg:block" />
        </div>
      </div>
    </div>
  );
}
