import { CheckCircle2Icon, EyeIcon, MessageSquareIcon, PencilIcon, RotateCcwIcon, SendIcon, Undo2Icon } from "lucide-react";
import type { WorkNotification } from "@/types/editorial";
import { cn } from "@/utils/cn";

const STYLE: Record<string, { icon: typeof SendIcon; className: string }> = {
  submitted: { icon: SendIcon, className: "bg-brand-soft text-brand" },
  resubmitted: { icon: SendIcon, className: "bg-brand-soft text-brand" },
  withdrawn: { icon: Undo2Icon, className: "bg-line-soft text-muted" },
  "review-started": { icon: EyeIcon, className: "bg-brand-soft text-brand" },
  "changes-requested": { icon: RotateCcwIcon, className: "bg-warn-soft text-warn" },
  approved: { icon: CheckCircle2Icon, className: "bg-ok-soft text-ok" },
  comment: { icon: MessageSquareIcon, className: "bg-line-soft text-ink-2" },
  edited: { icon: PencilIcon, className: "bg-warn-soft text-warn" },
};

export function NotificationIcon({ type }: { type: string }) {
  const style = STYLE[type] ?? STYLE.comment!;
  const Icon = style.icon;
  return (
    <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", style.className)} aria-hidden="true">
      <Icon className="h-3.5 w-3.5" />
    </span>
  );
}

/** Where a notification leads: the piece in the given workspace. */
export function notificationHref(n: Pick<WorkNotification, "contentId" | "type">, base: string) {
  if (!n.contentId) return base;
  const tab = n.type === "comment" || n.type === "changes-requested" ? "?panel=feedback" : "";
  return `${base}/${n.contentId}${tab}`;
}
