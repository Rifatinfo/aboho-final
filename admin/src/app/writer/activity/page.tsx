"use client";

import { HistoryIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WORKFLOW_VERBS } from "@/components/editorial/status";
import { Bn, EmptyState, ErrorState, PageHeader, Pagination, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import type { WorkActivity } from "@/types/editorial";
import { formatDateTime } from "@/utils/format";

/** Everything that happened to the writer's pieces: their own actions and their editor's. */
export default function WriterActivityPage() {
  const [page, setPage] = useState(1);
  const list = useApi<WorkActivity[]>("/writer/activity", { page, limit: 40 });
  return (
    <>
      <PageHeader title="Activity" description="A complete record of your drafts, submissions and your editor’s reviews." />
      <Panel bodyClassName="p-0">
        {list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data ? (
          <div className="p-4">
            <LoadingBlock rows={8} />
          </div>
        ) : list.data.length === 0 ? (
          <EmptyState icon={<HistoryIcon />} title="No activity yet" />
        ) : (
          <>
            <ol>
              {list.data.map((a) => (
                <li key={a.id} className="flex items-baseline gap-3 border-b border-line-soft px-4 py-2.5 text-[13.5px] last:border-0">
                  <span className="tnum w-36 shrink-0 text-[12px] text-muted">{formatDateTime(a.createdAt)}</span>
                  <span className="min-w-0 text-ink-2">
                    <span className="font-medium text-ink">{a.userName ?? "Someone"}</span> {WORKFLOW_VERBS[a.action] ?? a.action}
                    {a.entityLabel && (
                      <>
                        {" — "}
                        {a.entityId && a.action !== "delete" ? (
                          <Link href={`/writer/content/${a.entityId}`} className="hover:text-brand hover:underline">
                            <Bn>{a.entityLabel}</Bn>
                          </Link>
                        ) : (
                          <Bn>{a.entityLabel}</Bn>
                        )}
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <Pagination meta={list.meta} onPage={setPage} />
          </>
        )}
      </Panel>
    </>
  );
}
