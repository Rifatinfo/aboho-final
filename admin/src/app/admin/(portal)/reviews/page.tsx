"use client";

import { Suspense } from "react";
import { WorkList, type WorkTab } from "@/components/editorial/work-list";
import { LinkButton } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/kit";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import type { ContentTypeDef } from "@/types/cms";
import type { WriterAccount } from "@/types/editorial";

const TABS: WorkTab[] = [
  { key: "pending", label: "To review", status: "PENDING", count: (s) => s.pending },
  { key: "changes", label: "Sent back", status: "CHANGES_REQUESTED", count: (s) => s.CHANGES_REQUESTED },
  { key: "approved", label: "Approved", status: "APPROVED", count: (s) => s.APPROVED },
  { key: "published", label: "Published", status: "PUBLISHED", count: (s) => s.PUBLISHED },
  { key: "all", label: "All", count: (s) => s.total },
];

/** Writers' submissions waiting for this editor (admins see every writer's). */
export default function ReviewQueuePage() {
  const { can } = useAuth();
  const types = useApi<ContentTypeDef[]>("/cms/content/types");
  const writers = useApi<WriterAccount[]>(can("writers.manage") ? "/cms/writers" : null, { limit: 100 });
  const writerTypes = ["ARTICLE", "OPINION", "ANALYSIS", "INVESTIGATION", "INVESTIGATIVE_REPORT", "MEDIA_WATCH", "FACT_CHECK", "CASE_STUDY"];
  return (
    <>
      <PageHeader
        title="Review queue"
        description="Pieces your writers submitted. Open one to edit, comment, ask for changes or approve it; approved pieces are published from Content."
        actions={can("writers.manage") ? <LinkButton href="/admin/writers">Manage writers</LinkButton> : undefined}
      />
      <Suspense>
        <WorkList
          endpoint="/cms/reviews"
          hrefBase="/admin/reviews"
          tabs={TABS}
          showWriter
          types={types.data?.filter((t) => writerTypes.includes(t.type))}
          writers={writers.data?.map((w) => ({ id: w.id, name: w.name }))}
          empty={{ title: "Nothing to review", description: "When a writer submits a piece, it appears here and you get a notification." }}
        />
      </Suspense>
    </>
  );
}
