"use client";

import { BellIcon, CheckCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { NotificationIcon, notificationHref } from "./notification-ui";
import { Button } from "@/components/ui/button";
import { Bn, EmptyState, ErrorState, Pagination, Tabs } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api-client";
import type { WorkNotification } from "@/types/editorial";
import { cn } from "@/utils/cn";
import { formatDateTime, timeAgo } from "@/utils/format";

/** Feedback, approvals, revision requests and replies from the writer's editor. */
export function NotificationsList({ endpoint, hrefBase }: { endpoint: string; hrefBase: string }) {
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const list = useApi<WorkNotification[], { unread: number }>(endpoint, { page, limit: 25, unread: tab === "unread" || undefined });
  const unread = list.extra.unread ?? 0;
  const read = async (ids?: string[]) => {
    await api.post(`${endpoint}/read`, ids ? { ids } : {});
    await list.reload();
  };

  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3">
        <Tabs
          className="border-b-0"
          active={tab}
          onChange={(k) => { setTab(k); setPage(1); }}
          items={[
            { key: "all", label: "All" },
            { key: "unread", label: "Unread", count: unread },
          ]}
        />
        {unread > 0 && (
          <Button size="sm" variant="ghost" icon={<CheckCheckIcon className="h-4 w-4" />} onClick={() => read()}>
            Mark all as read
          </Button>
        )}
      </div>
      <div className="border-t border-line">
        {list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data ? (
          <div className="p-4">
            <LoadingBlock rows={5} />
          </div>
        ) : list.data.length === 0 ? (
          <EmptyState icon={<BellIcon />} title={tab === "unread" ? "You’re all caught up" : "No notifications yet"} />
        ) : (
          <>
            <ul>
              {list.data.map((n) => (
                <li key={n.id} className={cn("border-b border-line-soft last:border-0", !n.readAt && "bg-brand-soft/30")}>
                  <Link href={notificationHref(n, hrefBase)} onClick={() => !n.readAt && void read([n.id])} className="flex gap-3 px-4 py-3 hover:bg-paper">
                    <NotificationIcon type={n.type} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] text-ink">{n.title}</span>
                      {n.message && <Bn className="mt-0.5 line-clamp-2 block text-[13px] text-muted">{n.message}</Bn>}
                      <span className="mt-0.5 block text-[12px] text-faint" title={formatDateTime(n.createdAt)}>
                        {timeAgo(n.createdAt)}
                      </span>
                    </span>
                    {!n.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination meta={list.meta} onPage={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
