type PageSkeletonProps = {
  label: string;
  /** Matches the first band of the page so the swap-in doesn't flash. */
  tone?: 'white' | 'brand' | 'paper';
};

const toneClass = { white: 'bg-white', brand: 'bg-brand', paper: 'bg-paper' };
const blockClass = { white: 'bg-canvas', brand: 'bg-white/10', paper: 'bg-ink/5' };

/** Suspense fallback for section pages that render at request time. */
export function PageSkeleton({ label, tone = 'white' }: PageSkeletonProps) {
  const block = blockClass[tone];
  return (
    <div role="status" aria-label={label} className={`min-h-[70vh] ${toneClass[tone]}`}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="mx-auto max-w-[1105px] animate-pulse px-5 py-10 motion-reduce:animate-none">
        <div className={`h-10 w-56 ${block}`} />
        <div className={`mt-3 h-4 w-80 max-w-full ${block}`} />
        <div className={`mt-8 aspect-[16/7] w-full ${block}`} />
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`aspect-[4/3] ${block}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
