import type { ReactNode } from "react";
import type { ContentStatus } from "@/types/cms";
import { cn } from "@/utils/cn";

type Tone = "neutral" | "brand" | "ok" | "warn" | "danger" | "outline";

const tones: Record<Tone, string> = {
  neutral: "bg-line-soft text-ink-2",
  brand: "bg-brand-soft text-brand",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  outline: "border border-line text-muted",
};

export function Badge({ tone = "neutral", children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded px-1.5 py-0.5 text-[12px] font-medium", tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

const statusTone: Record<ContentStatus, Tone> = { PUBLISHED: "ok", SCHEDULED: "warn", DRAFT: "neutral", ARCHIVED: "outline" };
export const STATUS_LABEL: Record<ContentStatus, string> = {
  PUBLISHED: "Published",
  SCHEDULED: "Scheduled",
  DRAFT: "Draft",
  ARCHIVED: "Archived",
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  return (
    <Badge tone={statusTone[status]} dot>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
