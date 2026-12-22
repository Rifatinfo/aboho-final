import { CheckCircle2Icon, CircleDashedIcon, EyeIcon, RotateCcwIcon, SendIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import type { ContentStatus } from "@/types/cms";
import type { EditorialStatus, RevisionReason } from "@/types/editorial";
import { cn } from "@/utils/cn";

type Tone = "neutral" | "brand" | "ok" | "warn" | "danger" | "outline";

export const EDITORIAL_LABEL: Record<EditorialStatus, string> = {
  WRITING: "Draft",
  SUBMITTED: "Submitted",
  IN_REVIEW: "In review",
  CHANGES_REQUESTED: "Changes requested",
  APPROVED: "Approved",
};

const TONE: Record<EditorialStatus, Tone> = {
  WRITING: "neutral",
  SUBMITTED: "brand",
  IN_REVIEW: "brand",
  CHANGES_REQUESTED: "warn",
  APPROVED: "ok",
};

const ICON: Record<EditorialStatus, ReactNode> = {
  WRITING: <CircleDashedIcon className="h-3.5 w-3.5" />,
  SUBMITTED: <SendIcon className="h-3.5 w-3.5" />,
  IN_REVIEW: <EyeIcon className="h-3.5 w-3.5" />,
  CHANGES_REQUESTED: <RotateCcwIcon className="h-3.5 w-3.5" />,
  APPROVED: <CheckCircle2Icon className="h-3.5 w-3.5" />,
};

/** Workflow state; approved work that went live reads "Published". */
export function EditorialBadge({ status, published, className }: { status: EditorialStatus; published?: ContentStatus; className?: string }) {
  if (status === "APPROVED" && published === "PUBLISHED") {
    return (
      <Badge tone="ok" className={className}>
        <CheckCircle2Icon className="h-3.5 w-3.5" /> Published
      </Badge>
    );
  }
  return (
    <Badge tone={TONE[status]} className={className}>
      {ICON[status]} {EDITORIAL_LABEL[status]}
    </Badge>
  );
}

/** What each state means for the writer, shown on the writing screen. */
export const WRITER_STATUS_COPY: Record<EditorialStatus, { title: string; body: string }> = {
  WRITING: { title: "Draft", body: "Only you can see this. Everything saves automatically; submit it when it’s ready for your editor." },
  SUBMITTED: { title: "Waiting for your editor", body: "Your editor has been notified. Choose “Edit again” to take it back and keep editing; you can until they approve it." },
  IN_REVIEW: { title: "Your editor is reviewing", body: "Editing is paused while your editor reviews. Choose “Edit again” to take it back and make changes; once they approve it, editing is closed." },
  CHANGES_REQUESTED: { title: "Changes requested", body: "Your editor sent this back with feedback. Make the changes, mark each request done, then resubmit." },
  APPROVED: { title: "Approved", body: "Your editor approved this piece, so editing is closed. It will be published from the newsroom." },
};

export const REVISION_LABEL: Record<RevisionReason, string> = {
  AUTOSAVE: "Autosave",
  MANUAL: "Saved version",
  SUBMITTED: "Submitted",
  EDITOR_EDIT: "Editor’s edit",
  RESTORED: "Restored",
  APPROVED: "Approved",
};

const REVISION_DOT: Record<RevisionReason, string> = {
  AUTOSAVE: "bg-line",
  MANUAL: "bg-ink-2",
  SUBMITTED: "bg-brand",
  EDITOR_EDIT: "bg-warn",
  RESTORED: "bg-focus",
  APPROVED: "bg-ok",
};

export function RevisionDot({ reason }: { reason: RevisionReason }) {
  return <span className={cn("inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-surface", REVISION_DOT[reason])} aria-hidden="true" />;
}

/** "Rina submitted" for workflow activity entries. */
export const WORKFLOW_VERBS: Record<string, string> = {
  write: "started the draft",
  submit: "submitted it for review",
  resubmit: "resubmitted it",
  withdraw: "withdrew it from review",
  "review-start": "started reviewing",
  "request-changes": "asked for changes",
  approve: "approved it",
  publish: "published it",
  unpublish: "unpublished it",
  comment: "commented",
  "editor-edit": "edited the text",
  "save-version": "saved a version",
  "restore-version": "restored an earlier version",
  update: "updated it",
  delete: "deleted it",
};
