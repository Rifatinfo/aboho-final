"use client";

import { GitCompareArrowsIcon, HistoryIcon, RotateCcwIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Bn, EmptyState, Tabs } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { api, getErrorMessage } from "@/lib/api-client";
import { diffStats, diffWords, docToParagraphs, type DiffPart } from "@/lib/text-diff";
import type { RichDoc } from "@/types/cms";
import type { RevisionDetail, RevisionSummary, Workspace } from "@/types/editorial";
import { cn } from "@/utils/cn";
import { formatDateTime, timeAgo } from "@/utils/format";
import { REVISION_LABEL, RevisionDot, WORKFLOW_VERBS } from "./status";

export interface ComparableText {
  title: string;
  subtitle?: string | null;
  excerpt?: string | null;
  body?: RichDoc | null;
}

/** One readable text per version, for comparison. */
export function comparable(v: ComparableText) {
  return [v.title, v.subtitle, v.excerpt, ...docToParagraphs(v.body)].filter((s): s is string => Boolean(s && s.trim())).join("\n\n");
}

export function DiffView({ parts, className }: { parts: DiffPart[]; className?: string }) {
  return (
    <div className={cn("whitespace-pre-wrap break-words font-bn text-[15px] leading-[1.85] text-ink-2", className)}>
      {parts.map((p, i) =>
        p.kind === "same" ? (
          <span key={i}>{p.text}</span>
        ) : p.kind === "added" ? (
          <ins key={i} className="rounded-sm bg-ok-soft text-ok no-underline decoration-ok/40 [text-decoration-line:underline]">
            {p.text}
          </ins>
        ) : (
          <del key={i} className="rounded-sm bg-danger-soft text-danger/80">
            {p.text}
          </del>
        ),
      )}
    </div>
  );
}

function VersionDialog({
  base,
  revision,
  current,
  onClose,
  onRestore,
}: {
  base: string;
  revision: RevisionSummary | null;
  current: ComparableText;
  onClose: () => void;
  onRestore?: (r: RevisionSummary) => void;
}) {
  const detail = useApi<RevisionDetail>(revision ? `${base}/revisions/${revision.id}` : null);
  const [tab, setTab] = useState("compare");
  const data = detail.loading ? null : detail.data;
  const error = detail.error;
  const parts = useMemo(
    () =>
      data
        ? diffWords(comparable({ title: data.snapshot.title ?? "", subtitle: data.snapshot.subtitle, excerpt: data.snapshot.excerpt, body: data.snapshot.body }), comparable(current))
        : [],
    [data, current],
  );
  const stats = diffStats(parts);

  return (
    <Modal
      open={Boolean(revision)}
      onClose={onClose}
      size="xl"
      title={revision ? `Version ${revision.number} · ${REVISION_LABEL[revision.reason]}` : ""}
      description={revision ? `${revision.authorName ?? "Someone"} · ${formatDateTime(revision.updatedAt)}${revision.note ? ` · ${revision.note}` : ""}` : undefined}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {onRestore && revision && (
            <Button variant="primary" icon={<RotateCcwIcon className="h-4 w-4" />} onClick={() => onRestore(revision)}>
              Restore this version
            </Button>
          )}
        </>
      }
    >
      {error && <p className="text-sm text-danger">{error}</p>}
      {!data && !error && <LoadingBlock rows={6} />}
      {data && (
        <>
          <Tabs
            className="mb-4"
            active={tab}
            onChange={setTab}
            items={[
              { key: "compare", label: "Changes since this version" },
              { key: "view", label: "This version" },
            ]}
          />
          {tab === "compare" ? (
            <>
              <p className="mb-3 text-[12.5px] text-muted">
                Compared with the current text: <span className="font-medium text-ok">+{stats.added} words</span> · <span className="font-medium text-danger">−{stats.removed} words</span>
              </p>
              {stats.added === 0 && stats.removed === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted">The text is the same as this version.</p>
              ) : (
                <DiffView parts={parts} className="max-h-[60vh] overflow-y-auto rounded-md border border-line-soft bg-paper/50 p-4 scrollbar-thin" />
              )}
            </>
          ) : (
            <article className="max-h-[62vh] overflow-y-auto rounded-md border border-line-soft p-5 scrollbar-thin">
              {data.featuredImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.featuredImage.url} alt="" className="mb-4 aspect-video w-full rounded object-cover" />
              )}
              <Bn className="block text-[22px] font-bold leading-snug text-ink">{data.snapshot.title || "Untitled"}</Bn>
              {data.snapshot.subtitle && <Bn className="mt-1 block text-[16px] text-ink-2">{data.snapshot.subtitle}</Bn>}
              {data.snapshot.excerpt && <Bn className="mt-3 block border-l-2 border-line pl-3 text-[14.5px] text-muted">{data.snapshot.excerpt}</Bn>}
              <div className="mt-4 space-y-3">
                {docToParagraphs(data.snapshot.body).map((p, i) => (
                  <Bn key={i} className="block text-[15px] leading-[1.85] text-ink-2">
                    {p}
                  </Bn>
                ))}
              </div>
            </article>
          )}
        </>
      )}
    </Modal>
  );
}

/**
 * Versions of a piece (with compare & restore) and its activity. Restoring
 * replaces the current text; the replaced text stays in the history.
 */
export function HistoryPanel({
  base,
  revisions,
  history,
  current,
  canRestore,
  onRestored,
}: {
  base: string;
  revisions: RevisionSummary[];
  history: Workspace["history"];
  current: ComparableText;
  canRestore: boolean;
  onRestored: (workspace: Workspace, message: string) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState("versions");
  const [viewing, setViewing] = useState<RevisionSummary | null>(null);

  const restore = async (r: RevisionSummary) => {
    const ok = await confirm({
      title: `Restore version ${r.number}?`,
      message: "The current text is replaced by this version. Nothing is lost: the current text stays in the history.",
      confirmLabel: "Restore",
      tone: "primary",
    });
    if (!ok) return;
    try {
      const { data, message } = await api.post<Workspace>(`${base}/revisions/${r.id}/restore`);
      setViewing(null);
      onRestored(data, message);
    } catch (error) {
      toast.error("Could not restore", getErrorMessage(error));
    }
  };

  return (
    <div>
      <Tabs
        className="mb-3"
        active={tab}
        onChange={setTab}
        items={[
          { key: "versions", label: "Versions", count: revisions.length },
          { key: "activity", label: "Activity", count: history.length },
        ]}
      />
      {tab === "versions" ? (
        revisions.length === 0 ? (
          <EmptyState className="py-8" icon={<HistoryIcon />} title="No versions yet" description="Versions are kept as you write, when you submit and when your editor makes changes." />
        ) : (
          <ol className="relative space-y-1 before:absolute before:bottom-3 before:left-[5px] before:top-3 before:w-px before:bg-line-soft">
            {revisions.map((r) => (
              <li key={r.id} className="relative">
                <button type="button" onClick={() => setViewing(r)} className="flex w-full items-start gap-3 rounded-md px-0 py-2 text-left hover:bg-paper">
                  <span className="pt-1.5">
                    <RevisionDot reason={r.reason} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-ink">
                        v{r.number} · {REVISION_LABEL[r.reason]}
                      </span>
                      <span className="tnum shrink-0 text-[11.5px] text-faint">{r.wordCount.toLocaleString()} words</span>
                    </span>
                    {r.note && <span className="block truncate text-[12.5px] text-ink-2">{r.note}</span>}
                    <span className="block text-[12px] text-muted">
                      {r.authorName ?? "Someone"} · <span title={formatDateTime(r.updatedAt)}>{timeAgo(r.updatedAt)}</span>
                    </span>
                  </span>
                  <GitCompareArrowsIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-faint" />
                </button>
              </li>
            ))}
          </ol>
        )
      ) : history.length === 0 ? (
        <EmptyState className="py-8" icon={<HistoryIcon />} title="No activity yet" />
      ) : (
        <ol className="space-y-2.5">
          {history.map((h) => (
            <li key={h.id} className="flex gap-2.5 text-[13px]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" aria-hidden="true" />
              <span className="min-w-0">
                <span className="text-ink-2">
                  <span className="font-medium text-ink">{h.userName ?? "Someone"}</span> {WORKFLOW_VERBS[h.action] ?? h.action}
                </span>
                <span className="block text-[12px] text-faint" title={formatDateTime(h.createdAt)}>
                  {timeAgo(h.createdAt)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <VersionDialog base={base} revision={viewing} current={current} onClose={() => setViewing(null)} onRestore={canRestore ? restore : undefined} />
    </div>
  );
}
