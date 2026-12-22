"use client";

import { FileTextIcon, MessageSquareWarningIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Bn, EmptyState, ErrorState, Pagination, SearchInput, Table, Tabs, Td, Th } from "@/components/ui/kit";
import { Select } from "@/components/ui/field";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi, useDebounced } from "@/hooks/use-api";
import type { ContentTypeDef } from "@/types/cms";
import type { WorkStats, WorkSummary } from "@/types/editorial";
import { formatDateTime, timeAgo } from "@/utils/format";
import { EditorialBadge } from "./status";

export interface WorkTab {
  key: string;
  label: string;
  /** API status filter; omit for all. */
  status?: string;
  count?: (s: WorkStats) => number;
}

/**
 * The writer's pieces or the editor's review queue: tabs per workflow state,
 * search, format filter and a table that opens each piece.
 */
export function WorkList({
  endpoint,
  hrefBase,
  tabs,
  types,
  showWriter,
  empty,
  writers,
  actions,
}: {
  endpoint: string;
  hrefBase: string;
  tabs: WorkTab[];
  types?: ContentTypeDef[];
  showWriter?: boolean;
  empty: { title: string; description?: string; action?: ReactNode };
  writers?: { id: string; name: string }[];
  /** Buttons at the end of each row (e.g. the writer's Edit). */
  actions?: (item: WorkSummary, reload: () => void) => ReactNode;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const tab = tabs.find((t) => t.key === params.get("tab")) ?? tabs[0]!;
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [writerId, setWriterId] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const list = useApi<WorkSummary[], { counts: WorkStats }>(endpoint, {
    page,
    limit: 20,
    status: tab.status,
    search: q || undefined,
    type: type || undefined,
    writerId: writerId || undefined,
  });
  const counts = list.extra.counts;

  const setTab = (key: string) => {
    setPage(1);
    const next = new URLSearchParams(params.toString());
    if (key === tabs[0]!.key) next.delete("tab");
    else next.set("tab", key);
    router.replace(`?${next.toString()}`, { scroll: false });
  };

  return (
    <div className="rounded-lg border border-line bg-surface">
      <Tabs
        className="px-3"
        active={tab.key}
        onChange={setTab}
        items={tabs.map((t) => ({ key: t.key, label: t.label, count: counts && t.count ? t.count(counts) : undefined }))}
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-line-soft px-4 py-3">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by title…" className="w-full sm:w-72" />
        {types && (
          <Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="w-48" aria-label="Format">
            <option value="">All formats</option>
            {types.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </Select>
        )}
        {writers && writers.length > 1 && (
          <Select value={writerId} onChange={(e) => { setWriterId(e.target.value); setPage(1); }} className="w-48" aria-label="Writer">
            <option value="">All writers</option>
            {writers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      {list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <div className="p-4">
          <LoadingBlock rows={6} />
        </div>
      ) : list.data.length === 0 ? (
        <EmptyState icon={<FileTextIcon />} title={q ? `Nothing matches “${q}”` : empty.title} description={q ? undefined : empty.description} action={q ? undefined : empty.action} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                {showWriter && <Th>Writer</Th>}
                <Th>Status</Th>
                <Th className="text-right">Words</Th>
                <Th>{tab.status === "WRITING" ? "Last edited" : showWriter ? "Submitted" : "Updated"}</Th>
                {actions && <Th className="text-right"><span className="sr-only">Actions</span></Th>}
              </tr>
            </thead>
            <tbody>
              {list.data.map((item) => {
                const when = showWriter && tab.status !== "WRITING" ? (item.submittedAt ?? item.updatedAt) : item.updatedAt;
                return (
                  <tr key={item.id} className="group hover:bg-paper/70">
                    <Td>
                      <Link href={`${hrefBase}/${item.id}`} className="flex min-w-0 items-center gap-3">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image.url} alt="" className="h-10 w-14 shrink-0 rounded object-cover" />
                        ) : (
                          <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded bg-line-soft text-faint">
                            <FileTextIcon className="h-4 w-4" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <Bn className="line-clamp-1 block text-[14.5px] font-semibold text-ink group-hover:text-brand">{item.title || "Untitled draft"}</Bn>
                          <span className="block text-[12px] text-muted">
                            {item.typeLabel}
                            {item.category && (
                              <>
                                {" · "}
                                <Bn>{item.category.name}</Bn>
                              </>
                            )}
                            {item.submissionCount > 1 && ` · round ${item.submissionCount}`}
                          </span>
                        </span>
                      </Link>
                    </Td>
                    {showWriter && <Td className="whitespace-nowrap text-[13px] text-ink-2">{item.writer?.name ?? "—"}</Td>}
                    <Td>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <EditorialBadge status={item.editorialStatus} published={item.status} />
                        {item.openRequests > 0 && item.editorialStatus === "CHANGES_REQUESTED" && (
                          <span className="inline-flex items-center gap-1 text-[12px] text-warn" title="Open revision requests">
                            <MessageSquareWarningIcon className="h-3.5 w-3.5" /> {item.openRequests}
                          </span>
                        )}
                      </span>
                    </Td>
                    <Td className="tnum text-right text-[13px] text-ink-2">{item.wordCount.toLocaleString()}</Td>
                    <Td className="whitespace-nowrap text-[13px] text-muted">
                      <span title={formatDateTime(when)}>{timeAgo(when)}</span>
                    </Td>
                    {actions && <Td className="whitespace-nowrap text-right">{actions(item, () => void list.reload())}</Td>}
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <Pagination meta={list.meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
