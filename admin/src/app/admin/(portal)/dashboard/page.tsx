"use client";

import { FolderTreeIcon, ImageUpIcon, LayoutTemplateIcon, MenuSquareIcon, PlusIcon, TagsIcon } from "lucide-react";
import Link from "next/link";
import { CategoryBars, PublishingChart } from "@/components/dashboard/charts";
import { describeActivity } from "@/components/activity/describe";
import { StatusBadge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Bn, EmptyState, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import type { ActivityLog, ContentSummary } from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatBytes, formatDateTime, timeAgo } from "@/utils/format";

interface Dashboard {
  totals: Record<string, number>;
  byType: { type: string; label: string; labelBn: string; count: number }[];
  byCategory: { id: string; name: string; total: number; published: number }[];
  activityChart: { date: string; published: number; created: number }[];
  recentContent: ContentSummary[];
  upcoming: ContentSummary[];
  recentActivity: ActivityLog[];
  recentPages: { id: string; key: string; title: string; path: string; updatedAt: string; isVisible: boolean }[];
}

function Tile({ label, value, href, hint, tone }: { label: string; value: number | string; href: string; hint?: string; tone?: "warn" | "ok" }) {
  return (
    <Link href={href} className="group rounded-lg border border-line bg-surface px-4 py-3 transition-colors hover:border-brand/50">
      <p className="text-[12.5px] text-muted">{label}</p>
      <p className={cn("tnum mt-1 text-[24px] font-semibold leading-none", tone === "warn" ? "text-warn" : tone === "ok" ? "text-ok" : "text-ink")}>{value}</p>
      {hint && <p className="mt-1.5 text-[12px] text-faint group-hover:text-muted">{hint}</p>}
    </Link>
  );
}

export default function DashboardPage() {
  const { user, can } = useAuth();
  const { data, error, loading, reload } = useApi<Dashboard>("/cms/dashboard");

  if (loading && !data) return <LoadingBlock rows={10} />;
  if (error || !data) return <ErrorState message={error ?? "Could not load the dashboard"} onRetry={reload} />;
  const t = data.totals;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const published30 = data.activityChart.reduce((s, d) => s + d.published, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${user?.name.split(" ")[0] ?? ""}`}
        description={
          t.scheduled
            ? `${t.scheduled} item${t.scheduled === 1 ? " is" : "s are"} scheduled and ${t.drafts} draft${t.drafts === 1 ? " is" : "s are"} waiting.`
            : `${t.drafts} draft${t.drafts === 1 ? " is" : "s are"} waiting. Nothing is scheduled.`
        }
        actions={
          can("content.create") && (
            <LinkButton href="/admin/content/create" variant="primary" icon={<PlusIcon className="h-4 w-4" />}>
              Create content
            </LinkButton>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Tile label="Categories" value={t.categories!} href="/admin/categories" hint="Main categories" />
        <Tile label="Subcategories" value={t.subcategories!} href="/admin/subcategories" />
        <Tile label="Pages" value={t.pages!} href="/admin/pages" hint={`${t.sections} sections`} />
        <Tile label="All content" value={t.content!} href="/admin/content" />
        <Tile label="Published" value={t.published!} href="/admin/content/published" tone="ok" />
        <Tile label="Drafts" value={t.drafts!} href="/admin/content/drafts" />
        <Tile label="Scheduled" value={t.scheduled!} href="/admin/content/scheduled" tone={t.scheduled ? "warn" : undefined} />
        <Tile label="Media files" value={t.media!} href="/admin/media" hint={formatBytes(t.mediaSize ?? 0)} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Items published per day" description={`Last 30 days · ${published30} published`}>
          <PublishingChart days={data.activityChart} />
        </Panel>
        <Panel title="Quick actions" bodyClassName="grid grid-cols-2 gap-2 p-3">
          {[
            { href: "/admin/content/create", label: "Write content", icon: <PlusIcon />, show: can("content.create") },
            { href: "/admin/media/upload", label: "Upload media", icon: <ImageUpIcon />, show: can("media.upload") },
            { href: "/admin/categories/create", label: "Add category", icon: <TagsIcon />, show: can("structure.manage") },
            { href: "/admin/sections", label: "Arrange sections", icon: <LayoutTemplateIcon />, show: true },
            { href: "/admin/menus", label: "Edit menus", icon: <MenuSquareIcon />, show: can("menus.manage") },
            { href: "/admin/navigation", label: "Open site map", icon: <FolderTreeIcon />, show: true },
          ]
            .filter((a) => a.show)
            .map((a) => (
              <Link key={a.href} href={a.href} className="flex items-center gap-2.5 rounded-md border border-line-soft px-3 py-3 text-[13.5px] font-medium hover:border-brand/40 hover:bg-brand-soft/50 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-brand">
                {a.icon}
                {a.label}
              </Link>
            ))}
          {data.upcoming.length > 0 && (
            <div className="col-span-2 mt-2 rounded-md bg-warn-soft/60 p-3">
              <p className="mb-1.5 text-[12.5px] font-medium text-warn">Scheduled next</p>
              <ul className="space-y-1">
                {data.upcoming.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <Link href={`/admin/content/edit/${c.id}`} className="min-w-0 truncate hover:text-brand">
                      <Bn>{c.title}</Bn>
                    </Link>
                    <span className="shrink-0 text-[12px] text-muted">{c.scheduledAt ? formatDateTime(c.scheduledAt) : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Recently edited content" actions={<Link href="/admin/content" className="text-[12.5px] font-medium text-brand hover:underline">All content</Link>} bodyClassName="p-0">
          {data.recentContent.length === 0 ? (
            <EmptyState title="No content yet" description="Create the first item to see it here." />
          ) : (
            <ul className="divide-y divide-line-soft">
              {data.recentContent.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/content/edit/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-paper/60">
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.image.url} alt="" className="h-9 w-12 shrink-0 rounded object-cover" />
                    ) : (
                      <span className="h-9 w-12 shrink-0 rounded bg-line-soft" />
                    )}
                    <span className="min-w-0 flex-1">
                      <Bn className="block truncate text-[14px] font-medium">{c.title}</Bn>
                      <span className="text-[12px] text-muted">
                        {c.typeLabel}
                        {c.category && <> · <Bn>{c.category.name}</Bn></>}
                      </span>
                    </span>
                    <StatusBadge status={c.status} />
                    <span className="hidden w-20 text-right text-[12px] text-muted sm:block">{timeAgo(c.updatedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent activity" actions={can("logs.view") && <Link href="/admin/activity-logs" className="text-[12.5px] font-medium text-brand hover:underline">All activity</Link>} bodyClassName="p-0">
          <ul className="divide-y divide-line-soft">
            {data.recentActivity.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">No activity yet.</li>}
            {data.recentActivity.map((log) => (
              <li key={log.id} className="px-4 py-2.5">
                <p className="text-[13px] leading-snug text-ink-2">{describeActivity(log)}</p>
                <p className="mt-0.5 text-[12px] text-faint">{timeAgo(log.createdAt)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          title="Content per category"
          description="Ranked by total items"
          actions={
            <span className="flex items-center gap-3 text-[12px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-sm bg-brand" /> Published
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-sm bg-brand/35" /> All statuses
              </span>
            </span>
          }
        >
          <CategoryBars rows={data.byCategory} />
        </Panel>
        <div className="space-y-6">
          <Panel title="Recently updated pages" bodyClassName="p-0">
            <ul className="divide-y divide-line-soft">
              {data.recentPages.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/pages/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-paper/60">
                    <span className="min-w-0">
                      <Bn className="block truncate text-[14px] font-medium">{p.title}</Bn>
                      <span className="font-mono text-[11.5px] text-muted">{p.path}</span>
                    </span>
                    <span className="shrink-0 text-[12px] text-muted">{timeAgo(p.updatedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Content by type" bodyClassName="p-0">
            <ul className="divide-y divide-line-soft">
              {data.byType
                .filter((x) => x.count > 0)
                .map((x) => (
                  <li key={x.type}>
                    <Link href={`/admin/content?type=${x.type}`} className="flex items-center justify-between px-4 py-2 text-[13px] hover:bg-paper/60">
                      <span>
                        {x.label} <Bn className="text-muted">{x.labelBn}</Bn>
                      </span>
                      <span className="tnum text-muted">{x.count}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
