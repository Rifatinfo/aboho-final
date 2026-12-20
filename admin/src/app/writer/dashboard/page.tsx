"use client";

import { ArrowRightIcon, CheckCircle2Icon, CircleDashedIcon, FileTextIcon, GlobeIcon, PenLineIcon, RotateCcwIcon, SendIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { EditorialBadge, WORKFLOW_VERBS } from "@/components/editorial/status";
import { WeeklyFlowChart } from "@/components/editorial/weekly-chart";
import { LinkButton } from "@/components/ui/button";
import { Bn, EmptyState, ErrorState, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import type { WorkActivity, WorkSummary, WriterDashboard } from "@/types/editorial";
import { cn } from "@/utils/cn";
import { formatDateTime, timeAgo } from "@/utils/format";

function Stat({ label, value, icon, tone, href, hint }: { label: string; value: number | string; icon: ReactNode; tone: string; href?: string; hint?: string }) {
  const body = (
    <>
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", tone)}>{icon}</span>
      <span className="min-w-0">
        <span className="tnum block text-[24px] font-semibold leading-none text-ink">{value}</span>
        <span className="mt-1 block text-[12.5px] text-muted">{label}</span>
        {hint && <span className="block text-[11.5px] text-faint">{hint}</span>}
      </span>
    </>
  );
  const cls = "flex items-start gap-3 rounded-lg border border-line bg-surface p-4 transition-colors";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-brand/40 hover:bg-paper/60")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function PieceRow({ item, meta }: { item: WorkSummary; meta?: ReactNode }) {
  return (
    <li>
      <Link href={`/writer/content/${item.id}`} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-paper">
        <span className="min-w-0 flex-1">
          <Bn className="line-clamp-1 block text-[14px] font-semibold text-ink">{item.title || "Untitled draft"}</Bn>
          <span className="block text-[12px] text-muted">
            {item.typeLabel} · {item.wordCount.toLocaleString()} words{meta ? <> · {meta}</> : null}
          </span>
        </span>
        <EditorialBadge status={item.editorialStatus} published={item.status} />
      </Link>
    </li>
  );
}

function ActivityList({ items, empty }: { items: WorkActivity[]; empty: string }) {
  if (!items.length) return <p className="py-6 text-center text-[13px] text-muted">{empty}</p>;
  return (
    <ol className="space-y-3">
      {items.map((a) => (
        <li key={a.id} className="flex gap-2.5 text-[13px]">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" aria-hidden="true" />
          <span className="min-w-0">
            <span className="text-ink-2">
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
            <span className="block text-[12px] text-faint" title={formatDateTime(a.createdAt)}>
              {timeAgo(a.createdAt)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function WriterDashboardPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApi<WriterDashboard>("/writer/dashboard");
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingBlock rows={8} />;
  const s = data.stats;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const review = data.insights.averageReviewHours;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between lg:p-6">
        <div>
          <h1 className="text-[22px] font-semibold text-ink">
            {greeting}, {user?.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {s.CHANGES_REQUESTED > 0
              ? `${s.CHANGES_REQUESTED} piece${s.CHANGES_REQUESTED > 1 ? "s need" : " needs"} your changes.`
              : s.pending > 0
                ? `${s.pending} piece${s.pending > 1 ? "s are" : " is"} with ${user?.editor?.name ?? "your editor"}.`
                : "Nothing is waiting on you. A good time to start something new."}
          </p>
        </div>
        <LinkButton href="/writer/content/new" variant="primary" icon={<PenLineIcon className="h-4 w-4" />}>
          Start writing
        </LinkButton>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Total written" value={s.total} icon={<FileTextIcon className="h-4 w-4" />} tone="bg-line-soft text-ink-2" href="/writer/content" hint={`${s.words.toLocaleString()} words`} />
        <Stat label="Ongoing drafts" value={s.WRITING} icon={<CircleDashedIcon className="h-4 w-4" />} tone="bg-line-soft text-ink-2" href="/writer/content?tab=drafts" />
        <Stat label="Pending approval" value={s.pending} icon={<SendIcon className="h-4 w-4" />} tone="bg-brand-soft text-brand" href="/writer/content?tab=pending" />
        <Stat label="Returned for changes" value={s.CHANGES_REQUESTED} icon={<RotateCcwIcon className="h-4 w-4" />} tone="bg-warn-soft text-warn" href="/writer/content?tab=changes" />
        <Stat label="Approved" value={s.APPROVED} icon={<CheckCircle2Icon className="h-4 w-4" />} tone="bg-ok-soft text-ok" href="/writer/content?tab=approved" />
        <Stat label="Completed (published)" value={s.PUBLISHED} icon={<GlobeIcon className="h-4 w-4" />} tone="bg-ok-soft text-ok" href="/writer/content?tab=published" />
      </div>

      {data.returned.length > 0 && (
        <Panel title="Needs your changes" description="Your editor sent these back with feedback." className="border-warn/40">
          <ul className="-mx-2">
            {data.returned.map((item) => (
              <PieceRow key={item.id} item={item} meta={item.openRequests ? `${item.openRequests} open request${item.openRequests > 1 ? "s" : ""}` : "requests addressed"} />
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Submissions & approvals" description="Last 8 weeks">
          <WeeklyFlowChart weeks={data.weekly} />
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-4 text-[13px]">
            <div>
              <p className="text-muted">Average review time</p>
              <p className="tnum text-[17px] font-semibold text-ink">{review === null ? "—" : review < 24 ? `${review} h` : `${Math.round((review / 24) * 10) / 10} days`}</p>
            </div>
            <div>
              <p className="text-muted">Approved on first submission</p>
              <p className="tnum text-[17px] font-semibold text-ink">{data.insights.firstTimeApprovalRate === null ? "—" : `${data.insights.firstTimeApprovalRate}%`}</p>
            </div>
          </div>
        </Panel>
        <Panel
          title="Ongoing drafts"
          actions={
            <Link href="/writer/content?tab=drafts" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
              All drafts <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {data.drafts.length === 0 ? (
            <EmptyState className="py-8" icon={<PenLineIcon />} title="No drafts in progress" />
          ) : (
            <ul className="-mx-2">
              {data.drafts.map((item) => (
                <PieceRow key={item.id} item={item} meta={`edited ${timeAgo(item.updatedAt)}`} />
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="With your editor">
          {data.awaiting.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted">Nothing waiting for review.</p>
          ) : (
            <ul className="-mx-2">
              {data.awaiting.map((item) => (
                <PieceRow key={item.id} item={item} meta={item.submittedAt ? `sent ${timeAgo(item.submittedAt)}` : undefined} />
              ))}
            </ul>
          )}
          {data.approved.length > 0 && (
            <>
              <p className="mb-1 mt-4 text-[12px] font-medium text-muted">Recently approved</p>
              <ul className="-mx-2">
                {data.approved.map((item) => (
                  <PieceRow key={item.id} item={item} meta={item.approvedAt ? timeAgo(item.approvedAt) : undefined} />
                ))}
              </ul>
            </>
          )}
        </Panel>
        <Panel title="Submission & approval history">
          <ActivityList items={data.history} empty="Your submissions and your editor’s decisions appear here." />
        </Panel>
        <Panel
          title="Recent activity"
          actions={
            <Link href="/writer/activity" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
              All <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ActivityList items={data.activity} empty="No activity yet." />
        </Panel>
      </div>
    </div>
  );
}
