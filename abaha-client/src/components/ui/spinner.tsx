import { cn } from "@/utils/cn";

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className={cn("inline-block size-5 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
      />
      <span className={label ? "text-sm text-subtle" : "sr-only"}>{label ?? "Loading"}</span>
    </span>
  );
}
