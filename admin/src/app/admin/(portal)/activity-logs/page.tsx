"use client";

import { ActivityIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { describeActivity } from "@/components/activity/describe";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, SearchInput, Table, Td, Th } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi, useDebounced } from "@/hooks/use-api";
import type { ActivityLog } from "@/types/cms";
import { formatDateTime } from "@/utils/format";

interface Filters {
  actions: string[];
  entityTypes: string[];
  users: { userId: string; userName: string | null }[];
}

const ENTITY_HREF: Record<string, (id: string) => string> = {
  content: (id) => `/admin/content/edit/${id}`,
  category: (id) => `/admin/categories/${id}`,
  subcategory: (id) => `/admin/categories/${id}`,
  page: (id) => `/admin/pages/${id}`,
  section: (id) => `/admin/sections/${id}`,
  media: (id) => `/admin/media?selected=${id}`,
};

const tone = (action: string) =>
  action === "delete" ? "danger" : action === "publish" ? "ok" : action === "schedule" || action === "unpublish" || action === "archive" ? "warn" : "neutral";

function Logs() {
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [userId, setUserId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const entityId = params.get("entityId") ?? undefined;
  const q = useDebounced(search);
  const list = useApi<ActivityLog[], { filters?: Filters }>("/cms/activity-logs", {
    page,
    limit: 40,
    search: q || undefined,
    action: action || undefined,
    entityType: entityType || undefined,
    userId: userId || undefined,
    entityId,
    from: from ? new Date(from).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined,
  });
  const filters = list.extra.filters;
  const reset = () => {
    setSearch("");
    setAction("");
    setEntityType("");
    setUserId("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  return (
    <div>
      <PageHeader title="Activity logs" description="Who created, changed, published or deleted what, and when." />
      {entityId && (
        <p className="mb-3 text-[13px] text-muted">
          Showing the history of one item. <Link href="/admin/activity-logs" className="text-brand hover:underline">Show everything</Link>
        </p>
      )}
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 lg:flex-row lg:flex-wrap lg:items-center">
          <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search item or person" className="lg:w-64" />
          <Select aria-label="Person" value={userId} onChange={(e) => (setUserId(e.target.value), setPage(1))} className="lg:w-44">
            <option value="">Everyone</option>
            {(filters?.users ?? []).map((u) => (
              <option key={u.userId} value={u.userId}>
                {u.userName ?? u.userId}
              </option>
            ))}
          </Select>
          <Select aria-label="Action" value={action} onChange={(e) => (setAction(e.target.value), setPage(1))} className="lg:w-40">
            <option value="">All actions</option>
            {(filters?.actions ?? []).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
          <Select aria-label="Item type" value={entityType} onChange={(e) => (setEntityType(e.target.value), setPage(1))} className="lg:w-40">
            <option value="">All items</option>
            {(filters?.entityTypes ?? []).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-1.5 text-[12.5px] text-muted">
            From <Input type="date" value={from} onChange={(e) => (setFrom(e.target.value), setPage(1))} className="h-8 w-36" />
          </label>
          <label className="flex items-center gap-1.5 text-[12.5px] text-muted">
            to <Input type="date" value={to} onChange={(e) => (setTo(e.target.value), setPage(1))} className="h-8 w-36" />
          </label>
          <Button size="sm" variant="ghost" onClick={reset}>
            Reset
          </Button>
        </div>
        {list.loading && !list.data ? (
          <LoadingBlock rows={10} />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data?.length ? (
          <EmptyState icon={<ActivityIcon />} title="No activity matches" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>What happened</Th>
                <Th>Action</Th>
                <Th>Item</Th>
                <Th>IP</Th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((log) => {
                const href = log.entityId && log.action !== "delete" ? ENTITY_HREF[log.entityType]?.(log.entityId) : undefined;
                return (
                  <tr key={log.id} className="hover:bg-paper/60">
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(log.createdAt)}</Td>
                    <Td className="max-w-xl">
                      {href ? (
                        <Link href={href} className="font-bn text-[14px] hover:text-brand">
                          {describeActivity(log)}
                        </Link>
                      ) : (
                        <span className="font-bn text-[14px]">{describeActivity(log)}</span>
                      )}
                      {log.details && Array.isArray((log.details as { fields?: string[] }).fields) && (
                        <span className="block text-[12px] text-muted">Changed: {(log.details as { fields: string[] }).fields.join(", ")}</span>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={tone(log.action) as "neutral"}>{log.action}</Badge>
                    </Td>
                    <Td className="text-muted">{log.entityType}</Td>
                    <Td className="font-mono text-[12px] text-faint">{log.ipAddress ?? ""}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination meta={list.meta} onPage={setPage} />
      </Panel>
    </div>
  );
}

export default function ActivityLogsPage() {
  return (
    <Suspense>
      <Logs />
    </Suspense>
  );
}
