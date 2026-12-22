"use client";

import { EyeIcon, LockIcon, PenLineIcon, PencilIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { WorkList, type WorkTab } from "@/components/editorial/work-list";
import { Button, LinkButton } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/kit";
import { useConfirm } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { api, getErrorMessage } from "@/lib/api-client";
import type { WorkSummary, WriterMeta } from "@/types/editorial";

const TABS: WorkTab[] = [
  { key: "all", label: "All", count: (s) => s.total },
  { key: "drafts", label: "Drafts", status: "WRITING", count: (s) => s.WRITING },
  { key: "changes", label: "Needs changes", status: "CHANGES_REQUESTED", count: (s) => s.CHANGES_REQUESTED },
  { key: "pending", label: "With editor", status: "PENDING", count: (s) => s.pending },
  { key: "approved", label: "Approved", status: "APPROVED", count: (s) => s.APPROVED },
  { key: "published", label: "Published", status: "PUBLISHED", count: (s) => s.PUBLISHED },
];

/**
 * Edit: open straight away while the piece is the writer's (draft / changes requested); while it
 * is with the editor, take it back first (after asking). Once approved, the piece is the editor's
 * and editing is closed: only View.
 */
function EditAction({ item, reload }: { item: WorkSummary; reload: () => void }) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const href = `/writer/content/${item.id}`;
  const status = item.editorialStatus;

  if (status === "WRITING" || status === "CHANGES_REQUESTED")
    return (
      <LinkButton href={href} size="sm" icon={<PencilIcon className="h-3.5 w-3.5" />}>
        Edit
      </LinkButton>
    );

  if (status === "SUBMITTED" || status === "IN_REVIEW") {
    const takeBack = async () => {
      const ok = await confirm({
        title: "Take this piece back to edit?",
        message:
          status === "IN_REVIEW"
            ? "Your editor is reviewing it now. They'll be told you took it back, and it leaves their queue until you resubmit."
            : "It leaves your editor's queue until you resubmit it.",
        confirmLabel: "Take back and edit",
        tone: "primary",
      });
      if (!ok) return;
      setBusy(true);
      try {
        await api.post(`${href}/withdraw`);
        toast.success("Back with you", "Make your changes, then resubmit.");
        router.push(href);
      } catch (error) {
        toast.error("Couldn't take it back", getErrorMessage(error));
        reload();
      } finally {
        setBusy(false);
      }
    };
    return (
      <Button size="sm" loading={busy} icon={<PencilIcon className="h-3.5 w-3.5" />} onClick={takeBack}>
        Edit
      </Button>
    );
  }

  // Approved (and published): locked.
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-flex items-center gap-1 text-[12px] text-muted" title="Your editor approved this piece, so it can't be edited any more.">
        <LockIcon className="h-3.5 w-3.5" /> Locked
      </span>
      <LinkButton href={href} size="sm" variant="ghost" icon={<EyeIcon className="h-3.5 w-3.5" />}>
        View
      </LinkButton>
    </span>
  );
}

export default function WriterContentPage() {
  const meta = useApi<WriterMeta>("/writer/meta");
  return (
    <>
      <PageHeader
        title="My writing"
        description="Everything you’ve written, where it is in review, and what needs your attention."
        actions={
          <LinkButton href="/writer/content/new" variant="primary" icon={<PenLineIcon className="h-4 w-4" />}>
            New piece
          </LinkButton>
        }
      />
      <Suspense>
        <WorkList
          endpoint="/writer/content"
          hrefBase="/writer/content"
          tabs={TABS}
          types={meta.data?.types}
          actions={(item, reload) => <EditAction item={item} reload={reload} />}
          empty={{
            title: "Nothing here yet",
            description: "Start a piece; it saves itself as you write.",
            action: (
              <LinkButton href="/writer/content/new" variant="primary" icon={<PenLineIcon className="h-4 w-4" />}>
                Start writing
              </LinkButton>
            ),
          }}
        />
      </Suspense>
    </>
  );
}
