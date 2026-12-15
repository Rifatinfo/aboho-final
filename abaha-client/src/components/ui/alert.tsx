import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type Variant = "error" | "success" | "info";

const VARIANTS: Record<Variant, string> = {
  error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200",
  info: "border-line bg-muted text-foreground",
};

export function Alert({ variant = "info", children, className }: { variant?: Variant; children: ReactNode; className?: string }) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("rounded-lg border px-4 py-3 text-sm", VARIANTS[variant], className)}
    >
      {children}
    </div>
  );
}
