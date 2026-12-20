"use client";

import { PenLineIcon } from "lucide-react";
import { Suspense } from "react";
import { WorkList, type WorkTab } from "@/components/editorial/work-list";
import { LinkButton } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/kit";
import { useApi } from "@/hooks/use-api";
import type { WriterMeta } from "@/types/editorial";

const TABS: WorkTab[] = [
  { key: "all", label: "All", count: (s) => s.total },
  { key: "drafts", label: "Drafts", status: "WRITING", count: (s) => s.WRITING },
  { key: "changes", label: "Needs changes", status: "CHANGES_REQUESTED", count: (s) => s.CHANGES_REQUESTED },
  { key: "pending", label: "With editor", status: "PENDING", count: (s) => s.pending },
  { key: "approved", label: "Approved", status: "APPROVED", count: (s) => s.APPROVED },
  { key: "published", label: "Published", status: "PUBLISHED", count: (s) => s.PUBLISHED },
];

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
