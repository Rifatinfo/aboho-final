"use client";

type MenuToggleProps = {
  open: boolean;
  onClick: () => void;
  controls: string;
};

export function MenuToggle({ open, onClick, controls }: MenuToggleProps) {
  const bar =
    'absolute left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full bg-current transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={open ? 'মেনু বন্ধ করুন' : 'সব বিভাগ দেখুন'}
      className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        open ? 'text-brand' : 'text-brand hover:bg-brand-soft overlay:text-white overlay:hover:bg-white/10'
      }`}
    >
      <span className={`${bar} ${open ? 'top-1/2 -translate-y-1/2 rotate-45' : 'top-[13px]'}`} />
      <span className={`${bar} top-1/2 -translate-y-1/2 ${open ? 'opacity-0' : 'opacity-100'}`} />
      <span className={`${bar} ${open ? 'top-1/2 -translate-y-1/2 -rotate-45' : 'bottom-[13px]'}`} />
    </button>
  );
}