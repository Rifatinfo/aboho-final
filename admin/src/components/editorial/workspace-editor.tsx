"use client";

import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  BookmarkPlusIcon,
  CheckCircle2Icon,
  CheckIcon,
  CircleAlertIcon,
  CloudIcon,
  ExternalLinkIcon,
  HistoryIcon,
  LoaderCircleIcon,
  LockIcon,
  MessageSquareTextIcon,
  QuoteIcon,
  RotateCcwIcon,
  SearchCheckIcon,
  SendIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DynamicField } from "@/components/content/dynamic-fields";
import { draftKey, readDraft, removeDraft, writeDraft, type DraftBackup } from "@/components/content/draft-backup";
import { formFromDetail, toPayload, validateForPublish, type ContentForm } from "@/components/content/form-state";
import { SeoEditor } from "@/components/content/seo-editor";
import { useChat } from "@/components/chat/chat-provider";
import { WorkspaceChat } from "@/components/chat/workspace-chat";
import { countWords } from "@/components/editor/doc";
import { ReadOnlyDoc } from "@/components/editor/read-only-doc";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import type { SaveStatus } from "@/components/editor/status-bar";
import { ImageField } from "@/components/media/media-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Bn, Combobox, DropdownMenu, ErrorState, Tabs } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import { docToParagraphs } from "@/lib/text-diff";
import type { ContentDetail, MediaRef, RichDoc } from "@/types/cms";
import type { SaveResult, Workspace } from "@/types/editorial";
import { cn } from "@/utils/cn";
import { formatDateTime, timeAgo } from "@/utils/format";
import { HistoryPanel } from "./history-panel";
import { EditorialBadge, WRITER_STATUS_COPY } from "./status";

export interface CategoryOption {
  id: string;
  name: string;
  parentId: string | null;
}

type Role = "writer" | "editor";
type Panel = "details" | "seo" | "feedback" | "history";

const AUTOSAVE_MS = 1500;

/** Fields the workspace never sends: publishing, placement and promotion stay in the CMS. */
function savePayload(form: ContentForm, def: ContentDetail["typeDef"], role: Role) {
  const p: Record<string, unknown> = { ...toPayload(form, def) };
  for (const key of ["type", "placements", "isFeatured", "views", "publishedAt", "readMinutes", "thumbnailId", "gallery", "links", "ctas", "videoUrl"]) delete p[key];
  if (role === "writer") delete p.authorId;
  return p;
}

/** Same fields the API counts (body, description, format fields), so the header matches lists and stats. */
function plainCounts(form: ContentForm) {
  const parts = [...docToParagraphs(form.body), form.description];
  const collect = (value: unknown) => {
    if (typeof value === "string") parts.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  };
  collect(form.data);
  const text = parts.join(" ");
  return { words: countWords(text), chars: text.replace(/\s+/g, " ").trim().length };
}

function SaveIndicator({ status, savedAt, error }: { status: SaveStatus; savedAt: string | null; error: string | null }) {
  if (status === "saving")
    return (
      <span role="status" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand">
        <LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" /> Saving…
      </span>
    );
  if (status === "error")
    return (
      <span role="status" title={error ?? undefined} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-danger">
        <CircleAlertIcon className="h-3.5 w-3.5" /> Not saved
      </span>
    );
  if (status === "unsaved")
    return (
      <span role="status" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-warn">
        <span className="h-2 w-2 rounded-full bg-current" /> Unsaved changes
      </span>
    );
  return (
    <span role="status" className="inline-flex items-center gap-1.5 text-[12.5px] text-muted" title={savedAt ? formatDateTime(savedAt) : undefined}>
      <CloudIcon className="h-3.5 w-3.5" /> {savedAt ? `Saved ${timeAgo(savedAt)}` : "Saved"}
    </span>
  );
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("tnum inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-[12px] text-muted", className)}>{children}</span>;
}

/**
 * The writing (writer) and review (editor) screen for one piece. Saves itself
 * while editing, keeps a browser copy of unsaved edits, and carries the
 * conversation and version history beside the text.
 */
export function WorkspaceEditor({
  id,
  role,
  categories,
  backHref,
}: {
  id: string;
  role: Role;
  categories: CategoryOption[];
  backHref: string;
}) {
  const base = role === "writer" ? `/writer/content/${id}` : `/cms/reviews/${id}`;
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const ws = useApi<Workspace>(base);
  const chat = useChat();

  const [form, setFormState] = useState<ContentForm | null>(null);
  const [saved, setSaved] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [autosave, setAutosave] = useState<{ saving: boolean; error: string | null; at: string | null }>({ saving: false, error: null, at: null });
  const [conflict, setConflict] = useState<string | null>(null);
  const [backup, setBackup] = useState<DraftBackup | null>(null);
  const [panel, setPanel] = useState<Panel>((params.get("panel") as Panel) || (role === "editor" ? "feedback" : "details"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<string | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "submit" | "version" | "changes" | "approve">(null);
  const [dialogText, setDialogText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const loadedVersion = useRef<string | null>(null);
  const saving = useRef(false);
  const started = useRef(false);

  const data = ws.data;
  const def = data?.content.typeDef ?? null;
  const status = data?.workflow.editorialStatus ?? null;
  const editable = status ? (role === "writer" ? status === "WRITING" || status === "CHANGES_REQUESTED" : status !== "WRITING" && status !== "CHANGES_REQUESTED") : false;
  const storageKey = draftKey(`${role}:${id}`);

  // Load the piece into the form (and again after restore / submit, which change the text on the server).
  useEffect(() => {
    if (!data || !def) return;
    const version = data.content.updatedAt;
    if (loadedVersion.current === version) return;
    loadedVersion.current = version;
    const next = formFromDetail({ ...(data.content as ContentDetail), placements: [] });
    setFormState(next);
    setEditorKey((k) => k + 1);
    const json = JSON.stringify(savePayload(next, def, role));
    setSaved(json);
    setAutosave((a) => ({ ...a, at: version }));
    const stored = readDraft(storageKey);
    if (stored && JSON.stringify(savePayload(stored.form, def, role)) !== json) setBackup(stored);
    else if (stored) removeDraft(storageKey);
  }, [data, def, role, storageKey]);

  // An editor opening a submission starts the review (the writer is told).
  useEffect(() => {
    if (role !== "editor" || status !== "SUBMITTED" || started.current) return;
    started.current = true;
    void api.post(`${base}/start`).then(() => ws.reload());
  }, [role, status, base, ws]);

  const setForm = useCallback((fn: (f: ContentForm) => ContentForm) => setFormState((f) => (f ? fn(f) : f)), []);
  const payload = useMemo(() => (form && def ? savePayload(form, def, role) : null), [form, def, role]);
  const payloadJson = payload ? JSON.stringify(payload) : "";
  const dirty = Boolean(payload) && payloadJson !== saved;
  const counts = form ? plainCounts(form) : { words: 0, chars: 0 };

  const rebaseBody = (body: RichDoc) => {
    const savedPayload = saved ? (JSON.parse(saved) as Record<string, unknown>) : null;
    const unchanged = savedPayload?.body != null && JSON.stringify(savedPayload.body) === JSON.stringify(form?.body);
    setForm((f) => ({ ...f, body }));
    if (savedPayload && unchanged) setSaved(JSON.stringify({ ...savedPayload, body }));
  };
  const setBody = useCallback((body: RichDoc) => setForm((f) => ({ ...f, body })), [setForm]);
  const addImage = (image: MediaRef) => setForm((f) => ({ ...f, images: { ...f.images, [image.id]: image } }));

  // ─── Saving ────────────────────────────────────────────────────────────────

  const save = useCallback(
    async (snapshot: "auto" | "manual" = "auto", note?: string): Promise<boolean> => {
      if (!form || !payload || saving.current) return false;
      saving.current = true;
      setAutosave((a) => ({ ...a, saving: true, error: null }));
      const sent = JSON.stringify(payload);
      try {
        const { data: result } = await api.patch<SaveResult>(base, { ...payload, snapshot, ...(note && { note }), expectedUpdatedAt: form.updatedAt });
        loadedVersion.current = result.updatedAt;
        setFormState((f) => (f ? { ...f, updatedAt: result.updatedAt, slug: result.slug } : f));
        setSaved(sent.replace(/"slug":"[^"]*"/, `"slug":${JSON.stringify(result.slug)}`));
        setAutosave({ saving: false, error: null, at: result.updatedAt });
        removeDraft(storageKey);
        setErrors({});
        ws.setData((w) => (w ? { ...w, content: { ...w.content, updatedAt: result.updatedAt, slug: result.slug }, workflow: { ...w.workflow, wordCount: result.wordCount } } : w!));
        if (result.revisionCreated || snapshot === "manual") void refreshSide();
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 409 && error.message.includes("while you were editing")) setConflict(error.message);
        if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
        setAutosave((a) => ({ ...a, saving: false, error: getErrorMessage(error, "Autosave failed") }));
        return false;
      } finally {
        saving.current = false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshSide is stable enough; payload/form drive the save
    [form, payload, base, storageKey],
  );
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  // Refresh versions/history/threads without touching the text being edited.
  const refreshSide = async () => {
    try {
      const { data: fresh } = await api.get<Workspace>(base);
      ws.setData((w) => (w ? { ...w, threads: fresh.threads, revisions: fresh.revisions, history: fresh.history, readiness: fresh.readiness, workflow: fresh.workflow } : fresh));
    } catch {
      // The side panels just stay as they were.
    }
  };
  const refreshSideRef = useRef(refreshSide);
  useEffect(() => {
    refreshSideRef.current = refreshSide;
  });

  // A submission, revision request or approval for this piece arrives in the chat:
  // the status changed on the server, so bring the workspace up to date.
  useEffect(
    () =>
      chat.subscribe((event) => {
        if (event.type === "message-update" && event.message.content?.id === id) {
          void refreshSideRef.current();
          return;
        }
        if (event.type !== "message" || event.message.kind === "TEXT" || event.message.content?.id !== id || event.message.senderId === chat.me) return;
        if (dirtyRef.current) void refreshSideRef.current();
        else void ws.reload();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ws.reload is stable; refs carry the rest
    [chat.subscribe, chat.me, id],
  );

  // Autosave shortly after the last change; keep a browser copy meanwhile.
  useEffect(() => {
    if (!editable || !dirty || conflict || backup) return;
    const local = setTimeout(() => form && writeDraft(storageKey, { form, base: form.updatedAt, at: Date.now() }), 500);
    const remote = setTimeout(() => void saveRef.current("auto"), AUTOSAVE_MS);
    return () => {
      clearTimeout(local);
      clearTimeout(remote);
    };
  }, [payloadJson, editable, dirty, conflict, backup, form, storageKey]);

  // Warn before leaving with unsaved edits; save on the way out of the page.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  });
  useEffect(
    () => () => {
      if (dirtyRef.current) void saveRef.current("auto");
    },
    [],
  );

  // Ctrl+S saves now.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (editable && dirty) void saveRef.current("auto");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editable, dirty]);

  const saveStatus: SaveStatus = autosave.saving ? "saving" : dirty ? (autosave.error ? "error" : "unsaved") : "saved";

  // ─── Workflow actions ──────────────────────────────────────────────────────

  const applyWorkspace = (next: Workspace, message?: string) => {
    loadedVersion.current = null;
    ws.setData(next);
    if (message) toast.success(message);
  };

  const flush = async () => (dirty ? saveRef.current("auto") : true);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (error) {
      if (error instanceof ApiError && error.errors.length) {
        setErrors(error.fieldErrors);
        toast.error(error.message, error.errors.map((e) => e.message).join(" · "));
      } else toast.error("That didn’t work", getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const submit = () =>
    run("submit", async () => {
      if (!(await flush())) throw new Error("Save your changes first");
      const { data: next, message } = await api.post<Workspace>(`${base}/submit`, { note: dialogText.trim() || undefined });
      setDialog(null);
      setDialogText("");
      removeDraft(storageKey);
      applyWorkspace(next, message);
    });

  const withdraw = async () => {
    if (status === "IN_REVIEW") {
      const ok = await confirm({
        title: "Take this piece back to edit?",
        message: "Your editor is reviewing it now. They'll be told you took it back, and it leaves their queue until you resubmit.",
        confirmLabel: "Take back and edit",
        tone: "primary",
      });
      if (!ok) return;
    }
    await run("withdraw", async () => {
      const { data: next, message } = await api.post<Workspace>(`${base}/withdraw`);
      applyWorkspace(next, message);
    });
  };

  const saveVersion = () =>
    run("version", async () => {
      if (await saveRef.current("manual", dialogText.trim() || undefined)) {
        toast.success("Version saved", dialogText.trim() || undefined);
        setDialog(null);
        setDialogText("");
      }
    });

  const requestChanges = () =>
    run("changes", async () => {
      if (!(await flush())) throw new Error("Save your edits first");
      const { data: next, message } = await api.post<Workspace>(`${base}/request-changes`, { message: dialogText.trim(), ...(quote && { quote }) });
      setDialog(null);
      setDialogText("");
      setQuote(null);
      applyWorkspace(next, message);
    });

  const approve = () =>
    run("approve", async () => {
      if (!(await flush())) throw new Error("Save your edits first");
      const { data: next, message } = await api.post<Workspace>(`${base}/approve`, { message: dialogText.trim() || undefined });
      setDialog(null);
      setDialogText("");
      applyWorkspace(next, message);
    });

  const remove = async () => {
    const ok = await confirm({ title: "Delete this draft?", message: "It hasn’t been sent to your editor yet. This can’t be undone.", confirmLabel: "Delete draft" });
    if (!ok) return;
    await run("delete", async () => {
      await api.delete(base);
      removeDraft(storageKey);
      dirtyRef.current = false;
      toast.success("Draft deleted");
      router.replace(backHref);
    });
  };

  // ─── Rendering ─────────────────────────────────────────────────────────────

  if (ws.error && !data) return <ErrorState message={ws.error} onRetry={ws.reload} />;
  if (!data || !form || !def) return <LoadingBlock rows={10} />;

  const wf = data.workflow;
  const isWriter = role === "writer";
  // The author profile and featured image are the editor's to settle, so they don't block a writer's submission.
  const writerChecks = Object.entries(validateForPublish(form, def)).filter(([k]) => k !== "authorId" && k !== "featuredImageId");
  const openRequests = data.threads.filter((t) => t.kind === "REVISION_REQUEST" && !t.resolvedAt).length;
  const counterpart = isWriter ? (wf.reviewer ?? wf.writer?.editor ?? null) : (wf.writer ?? null);
  const chatUnread = counterpart ? (chat.conversations?.find((c) => c.other.id === counterpart.id)?.unread ?? 0) : 0;
  const livePath = def.detailPath && data.content.status === "PUBLISHED" ? `${env.siteUrl}${def.detailPath.replace(":slug", data.content.slug)}` : null;

  const roots = categories.filter((c) => !c.parentId);
  const under = (rootId: string | null) => {
    if (!rootId) return [];
    const out: { c: CategoryOption; depth: number }[] = [];
    const walk = (parent: string, depth: number) =>
      categories.filter((c) => c.parentId === parent).forEach((c) => {
        out.push({ c, depth });
        walk(c.id, depth + 1);
      });
    walk(rootId, 0);
    return out;
  };
  const subs = under(form.categoryId);

  const captureSelection = () => {
    const text = window.getSelection()?.toString().trim() ?? "";
    setSelection(text.length > 2 ? text.slice(0, 1000) : null);
  };

  const statusCopy = WRITER_STATUS_COPY[wf.editorialStatus];

  return (
    <div className="pb-16">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link href={backHref} className="mb-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-muted hover:text-ink">
            <ArrowLeftIcon className="h-3.5 w-3.5" /> {isWriter ? "My writing" : "Review queue"}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <EditorialBadge status={wf.editorialStatus} published={data.content.status} />
            <span className="text-[12.5px] text-muted">
              {def.label} · <Bn>{def.labelBn}</Bn>
            </span>
            {wf.submissionCount > 0 && <Chip>Round {wf.submissionCount}</Chip>}
            {!isWriter && wf.writer && <Chip>By {wf.writer.name}</Chip>}
          </div>
          <Bn className="mt-1.5 line-clamp-2 block text-[22px] font-bold leading-snug text-ink">{form.title || "Untitled draft"}</Bn>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <span className="mr-1 flex items-center gap-2">
            <Chip>{counts.words.toLocaleString()} words</Chip>
            <Chip className="hidden sm:inline-flex">{counts.chars.toLocaleString()} chars</Chip>
          </span>
          {editable && <SaveIndicator status={saveStatus} savedAt={autosave.at} error={autosave.error} />}
          {editable && (
            <Button size="sm" icon={<BookmarkPlusIcon className="h-4 w-4" />} onClick={() => { setDialogText(""); setDialog("version"); }}>
              Save version
            </Button>
          )}
          {isWriter && editable && (
            <Button variant="primary" size="sm" icon={<SendIcon className="h-4 w-4" />} onClick={() => { setDialogText(""); setDialog("submit"); }}>
              {wf.submissionCount > 0 ? "Resubmit" : "Submit for review"}
            </Button>
          )}
          {isWriter && (wf.editorialStatus === "SUBMITTED" || wf.editorialStatus === "IN_REVIEW") && (
            <Button size="sm" icon={<Undo2Icon className="h-4 w-4" />} loading={busy === "withdraw"} onClick={() => void withdraw()}>
              Edit again
            </Button>
          )}
          {!isWriter && (wf.editorialStatus === "SUBMITTED" || wf.editorialStatus === "IN_REVIEW") && (
            <>
              <Button size="sm" icon={<RotateCcwIcon className="h-4 w-4" />} onClick={() => { setDialogText(""); setDialog("changes"); }}>
                Request changes
              </Button>
              <Button variant="primary" size="sm" icon={<CheckIcon className="h-4 w-4" />} onClick={() => { setDialogText(""); setDialog("approve"); }}>
                Approve
              </Button>
            </>
          )}
          {!isWriter && wf.editorialStatus === "APPROVED" && (
            <Link href={`/admin/content/edit/${id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-2.5 text-[13px] font-medium text-white hover:bg-brand-strong">
              <ExternalLinkIcon className="h-4 w-4" /> {data.content.status === "PUBLISHED" ? "Open in CMS" : "Publish in CMS"}
            </Link>
          )}
          {livePath && (
            <a href={livePath} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] font-medium hover:bg-paper">
              <ExternalLinkIcon className="h-4 w-4" /> View live
            </a>
          )}
          {isWriter && wf.submissionCount === 0 && (
            <DropdownMenu actions={[{ label: "Delete draft", icon: <Trash2Icon className="h-4 w-4" />, danger: true, onSelect: remove }]} />
          )}
        </div>
      </div>

      {/* Status banner */}
      {isWriter ? (
        <div
          className={cn(
            "mb-5 flex items-start gap-3 rounded-lg border px-4 py-3",
            wf.editorialStatus === "CHANGES_REQUESTED" ? "border-warn/40 bg-warn-soft/60" : wf.editorialStatus === "APPROVED" ? "border-ok/30 bg-ok-soft/60" : editable ? "border-line bg-surface" : "border-brand/25 bg-brand-soft/60",
          )}
        >
          {editable ? <SearchCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted" /> : <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />}
          <div className="min-w-0 flex-1 text-[13px]">
            <p className="font-medium text-ink">
              {statusCopy.title}
              {wf.editorialStatus === "CHANGES_REQUESTED" && openRequests > 0 && ` · ${openRequests} request${openRequests > 1 ? "s" : ""} to address`}
            </p>
            <p className="mt-0.5 text-ink-2">{statusCopy.body}</p>
          </div>
          {wf.editorialStatus === "CHANGES_REQUESTED" && (
            <Button size="sm" variant="subtle" icon={<MessageSquareTextIcon className="h-4 w-4" />} onClick={() => setPanel("feedback")}>
              Open chat
            </Button>
          )}
        </div>
      ) : (
        <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-line bg-surface px-4 py-2.5 text-[12.5px] text-muted">
          {wf.writer && (
            <span>
              Writer <span className="font-medium text-ink">{wf.writer.name}</span>
            </span>
          )}
          {wf.submittedAt && <span>Submitted {timeAgo(wf.submittedAt)}</span>}
          {wf.reviewStartedAt && <span>Review started {timeAgo(wf.reviewStartedAt)}</span>}
          {wf.approvedAt && <span className="text-ok">Approved {timeAgo(wf.approvedAt)}</span>}
          {data.readiness.length > 0 && (
            <span className="inline-flex items-center gap-1 text-warn">
              <AlertTriangleIcon className="h-3.5 w-3.5" /> Before publishing: {data.readiness.map((r) => r.message).join(" · ")}
            </span>
          )}
        </div>
      )}

      {conflict && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger">
          <span>{conflict} Your unsaved text is kept in this browser.</span>
          <Button
            size="sm"
            onClick={() => {
              if (form) writeDraft(storageKey, { form, base: form.updatedAt, at: Date.now() });
              setConflict(null);
              loadedVersion.current = null;
              void ws.reload();
            }}
          >
            Load the latest version
          </Button>
        </div>
      )}

      {backup && editable && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warn/40 bg-warn-soft px-4 py-3 text-[13px] text-warn">
          <span>Unsaved edits from {timeAgo(new Date(backup.at))} were found in this browser.</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => { removeDraft(storageKey); setBackup(null); }}>
              Discard
            </Button>
            <Button size="sm" variant="primary" onClick={() => { setFormState({ ...backup.form, updatedAt: form.updatedAt }); setEditorKey((k) => k + 1); setBackup(null); }}>
              Restore them
            </Button>
          </span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* The text */}
        <div className="min-w-0 space-y-5" onMouseUp={!isWriter ? captureSelection : undefined} onKeyUp={!isWriter ? captureSelection : undefined}>
          {editable ? (
            <div className="rounded-lg border border-line bg-surface p-5 lg:p-7">
              <Field label={def.core.titleLabel} required error={errors.title}>
                {(fid, d) => (
                  <Textarea
                    id={fid}
                    bn
                    rows={2}
                    aria-describedby={d}
                    aria-invalid={Boolean(errors.title)}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value.replace(/\n/g, " ") }))}
                    className="border-transparent px-0 text-[26px] font-bold leading-snug shadow-none focus:border-transparent focus:ring-0"
                    placeholder="শিরোনাম লিখুন"
                  />
                )}
              </Field>
              {def.core.subtitle && (
                <Input
                  bn
                  aria-label={def.core.subtitle.label}
                  value={form.subtitle}
                  onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                  placeholder={`${def.core.subtitle.label} (ঐচ্ছিক)`}
                  className="mt-1 border-transparent px-0 text-[17px] text-ink-2 shadow-none focus:border-transparent focus:ring-0"
                />
              )}
              <div className="mt-4 space-y-4 border-t border-line-soft pt-4">
                {def.core.excerpt && (
                  <Field label={def.core.excerpt.label} required={def.core.excerpt.required} help={def.core.excerpt.help} error={errors.excerpt}>
                    {(fid, d) => <Textarea id={fid} bn rows={3} aria-describedby={d} aria-invalid={Boolean(errors.excerpt)} value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} />}
                  </Field>
                )}
                {def.core.description && (
                  <Field label={def.core.description.label} required={def.core.description.required} help={def.core.description.help} error={errors.description}>
                    {(fid, d) => <Textarea id={fid} bn rows={5} aria-describedby={d} aria-invalid={Boolean(errors.description)} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />}
                  </Field>
                )}
              </div>
            </div>
          ) : (
            <article className="rounded-lg border border-line bg-surface p-5 lg:p-7">
              {form.featuredImageId && form.images[form.featuredImageId] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.images[form.featuredImageId]!.url} alt={form.featuredImageAlt} className="mb-5 aspect-video w-full rounded-md object-cover" />
              )}
              <Bn className="block text-[26px] font-bold leading-snug text-ink">{form.title || "Untitled"}</Bn>
              {form.subtitle && <Bn className="mt-1 block text-[17px] text-ink-2">{form.subtitle}</Bn>}
              {(form.excerpt || form.description) && <Bn className="mt-4 block border-l-2 border-brand/40 pl-3 text-[15px] leading-relaxed text-muted">{form.excerpt || form.description}</Bn>}
            </article>
          )}

          {def.core.body &&
            (editable ? (
              <div>
                <RichTextEditor
                  key={editorKey}
                  value={form.body}
                  onChange={setBody}
                  onNormalize={rebaseBody}
                  label={def.core.body.label}
                  invalid={Boolean(errors.body)}
                  status={saveStatus}
                  statusDetail={autosave.error ?? undefined}
                />
                {errors.body && <p className="mt-2 text-[12.5px] text-danger">{errors.body}</p>}
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-surface p-5 lg:p-7">
                <ReadOnlyDoc value={form.body} />
              </div>
            ))}

          {def.fields.filter((f) => f.kind !== "audio").length > 0 && (
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="mb-4 text-[14px] font-semibold text-ink">{def.label} details</h2>
              <fieldset disabled={!editable} className="grid gap-4 md:grid-cols-2 disabled:opacity-80">
                {def.fields
                  .filter((f) => f.kind !== "audio")
                  .map((field) => (
                    <div key={field.key} className={cn(field.kind === "objectList" || field.kind === "textarea" || field.kind === "stringList" ? "md:col-span-2" : "")}>
                      <DynamicField
                        field={field}
                        data={form.data}
                        onChange={(key, value) => setForm((f) => ({ ...f, data: { ...f.data, [key]: value } }))}
                        images={form.images}
                        onImage={addImage}
                        error={errors[`data.${field.key}`]}
                      />
                    </div>
                  ))}
              </fieldset>
            </section>
          )}
        </div>

        {/* Side panel */}
        <aside className="min-w-0">
          <div className="sticky top-20 rounded-lg border border-line bg-surface">
            <Tabs
              className="px-2"
              active={panel}
              onChange={(k) => setPanel(k as Panel)}
              items={[
                { key: "details", label: <span className="inline-flex items-center gap-1.5"><SlidersHorizontalIcon className="h-3.5 w-3.5" />Details</span> },
                { key: "seo", label: "SEO" },
                { key: "feedback", label: <span className="inline-flex items-center gap-1.5"><MessageSquareTextIcon className="h-3.5 w-3.5" />Chat</span>, count: chatUnread || undefined },
                { key: "history", label: <span className="inline-flex items-center gap-1.5"><HistoryIcon className="h-3.5 w-3.5" />History</span> },
              ]}
            />
            <div className={panel === "feedback" ? "flex h-[calc(100dvh-21rem)] min-h-[420px] flex-col" : "max-h-[calc(100vh-11rem)] overflow-y-auto p-4 scrollbar-thin"}>
              {panel === "details" && (
                <fieldset disabled={!editable} className="space-y-4">
                  {def.subtype && (
                    <Field label={def.subtype.label} required={def.subtype.required} error={errors.subtype}>
                      {(fid) => (
                        <Select id={fid} value={form.subtype} onChange={(e) => setForm((f) => ({ ...f, subtype: e.target.value }))}>
                          <option value="">Choose…</option>
                          {def.subtype!.options.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </Select>
                      )}
                    </Field>
                  )}
                  <Field label="Category" required={def.core.category === "required"} error={errors.categoryId}>
                    {(fid) => (
                      <Combobox
                        id={fid}
                        bn
                        disabled={!editable}
                        clearable={def.core.category !== "required"}
                        invalid={Boolean(errors.categoryId)}
                        value={form.categoryId}
                        onChange={(value) => setForm((f) => ({ ...f, categoryId: value, subcategoryId: null }))}
                        placeholder="Choose a category"
                        options={roots.map((c) => ({ value: c.id, label: c.name }))}
                      />
                    )}
                  </Field>
                  {subs.length > 0 && (
                    <Field label="Subcategory" error={errors.subcategoryId}>
                      {(fid) => (
                        <Combobox
                          id={fid}
                          bn
                          clearable
                          disabled={!editable}
                          value={form.subcategoryId}
                          onChange={(value) => setForm((f) => ({ ...f, subcategoryId: value }))}
                          placeholder="Optional"
                          options={subs.map(({ c, depth }) => ({ value: c.id, label: c.name, depth }))}
                        />
                      )}
                    </Field>
                  )}
                  {def.core.featuredImage !== "none" && (
                    <div className="space-y-2">
                      <Field label={def.core.featuredImageLabel} required={!isWriter && def.core.featuredImage === "required"} help={isWriter ? "Optional. Your editor can add one before publishing." : undefined} error={errors.featuredImageId}>
                        {() => (
                          <ImageField
                            value={form.featuredImageId ? (form.images[form.featuredImageId] ?? null) : null}
                            onChange={(img) => {
                              if (!editable) return;
                              if (img) addImage(img);
                              setForm((f) => ({ ...f, featuredImageId: img?.id ?? null, featuredImageAlt: f.featuredImageAlt || img?.alt || "" }));
                            }}
                            invalid={Boolean(errors.featuredImageId)}
                          />
                        )}
                      </Field>
                      {form.featuredImageId && (
                        <>
                          <Input bn aria-label="Image alt text" placeholder="Alt text (describe the image)" value={form.featuredImageAlt} onChange={(e) => setForm((f) => ({ ...f, featuredImageAlt: e.target.value }))} />
                          <Input bn aria-label="Image caption" placeholder="Caption, e.g. ছবি: আবহ" value={form.featuredImageCaption} onChange={(e) => setForm((f) => ({ ...f, featuredImageCaption: e.target.value }))} />
                        </>
                      )}
                    </div>
                  )}
                  {(def.core.author === "text" || def.core.author === "either") && (
                    <Field label="Byline" help={isWriter ? "How your name appears on the piece." : undefined}>
                      {(fid) => <Input id={fid} bn value={form.authorName} onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))} />}
                    </Field>
                  )}
                  {def.core.author === "profile-required" && isWriter && (
                    <p className="rounded-md bg-paper px-3 py-2 text-[12.5px] text-muted">The author profile for this format is set by your editor before publishing.</p>
                  )}
                  <Field label="Tags" help="Separate with commas.">
                    {(fid) => (
                      <Input
                        id={fid}
                        bn
                        key={`tags-${editorKey}`}
                        defaultValue={form.tags.join(", ")}
                        onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }))}
                      />
                    )}
                  </Field>
                  {isWriter && editable && (
                    <div className="rounded-md border border-line-soft bg-paper/60 p-3">
                      <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Before you submit</p>
                      {writerChecks.length === 0 ? (
                        <p className="inline-flex items-center gap-1.5 text-[12.5px] text-ok">
                          <CheckCircle2Icon className="h-3.5 w-3.5" /> Everything required is filled in.
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {writerChecks.map(([key, message]) => (
                            <li key={key} className="flex items-start gap-1.5 text-[12.5px] text-warn">
                              <CircleAlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {message}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </fieldset>
              )}

              {panel === "seo" && (
                <fieldset disabled={!editable} className="space-y-4">
                  <Field label="Slug" error={errors.slug} help={def.detailPath ? `URL: ${def.detailPath.replace(":slug", form.slug || "…")}` : undefined}>
                    {(fid, d) => <Input id={fid} aria-describedby={d} value={/^draft-[a-f0-9]+$/.test(form.slug) ? "" : form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="Made from the title when you submit" className="font-mono text-[13px]" />}
                  </Field>
                  <SeoEditor
                    value={form.seo}
                    onChange={(seo) => setForm((f) => ({ ...f, seo }))}
                    images={form.images}
                    onImage={addImage}
                    fallbackTitle={form.title}
                    fallbackDescription={form.excerpt || form.description}
                    path={def.detailPath?.replace(":slug", form.slug || "…")}
                    siteUrl={env.siteUrl}
                  />
                </fieldset>
              )}

              {panel === "feedback" && (
                <>
                  {!isWriter && selection && !quote && (
                    <button type="button" onClick={() => setQuote(selection)} className="m-3 mb-0 flex shrink-0 items-center gap-2 rounded-md border border-dashed border-warn/50 bg-warn-soft/40 px-3 py-2 text-left text-[12.5px] text-warn hover:bg-warn-soft">
                      <QuoteIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="min-w-0 truncate">
                        Quote selection: <Bn>“{selection}”</Bn>
                      </span>
                    </button>
                  )}
                  <WorkspaceChat
                    counterpartId={counterpart?.id ?? null}
                    counterpartName={counterpart?.name}
                    contentId={id}
                    quote={quote}
                    onClearQuote={() => setQuote(null)}
                    onRequestChanged={() => void refreshSide()}
                    className="min-h-0 flex-1"
                  />
                </>
              )}

              {panel === "history" && (
                <HistoryPanel
                  base={base}
                  revisions={data.revisions}
                  history={data.history}
                  current={{ title: form.title, subtitle: form.subtitle, excerpt: form.excerpt || form.description, body: form.body }}
                  canRestore={editable}
                  onRestored={(next, message) => {
                    removeDraft(storageKey);
                    applyWorkspace(next, message);
                  }}
                />
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Dialogs */}
      <Modal
        open={dialog === "submit"}
        onClose={() => setDialog(null)}
        title={wf.submissionCount > 0 ? "Resubmit to your editor" : "Submit for review"}
        description={wf.writer?.editor ? `${wf.writer.editor.name} will be notified.` : undefined}
        footer={
          <>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="primary" icon={<SendIcon className="h-4 w-4" />} loading={busy === "submit"} disabled={writerChecks.length > 0} onClick={submit}>
              {wf.submissionCount > 0 ? "Resubmit" : "Submit"}
            </Button>
          </>
        }
      >
        {writerChecks.length > 0 ? (
          <div className="rounded-md border border-warn/40 bg-warn-soft/60 p-3">
            <p className="mb-1.5 text-[13px] font-medium text-warn">Finish these first</p>
            <ul className="space-y-1 text-[13px] text-ink-2">
              {writerChecks.map(([key, message]) => (
                <li key={key}>· {message}</li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <p className="mb-3 text-[13px] text-ink-2">
              Editing pauses while your editor reviews it. {wf.editorialStatus === "CHANGES_REQUESTED" && openRequests > 0 && `${openRequests} revision request${openRequests > 1 ? "s are" : " is"} still open — mark them done if you’ve addressed them.`}
            </p>
            <Field label="Note for your editor" help="Optional. What changed, what to look at.">
              {(fid) => <Textarea id={fid} bn rows={4} value={dialogText} onChange={(e) => setDialogText(e.target.value)} />}
            </Field>
          </>
        )}
      </Modal>

      <Modal
        open={dialog === "version"}
        onClose={() => setDialog(null)}
        size="sm"
        title="Save a version"
        description="A named point in the history you can compare with or go back to."
        footer={
          <>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="primary" loading={busy === "version"} onClick={saveVersion}>
              Save version
            </Button>
          </>
        }
      >
        <Field label="Name (optional)">
          {(fid) => <Input id={fid} bn autoFocus value={dialogText} maxLength={300} onChange={(e) => setDialogText(e.target.value)} placeholder="e.g. Before rewriting the intro" />}
        </Field>
      </Modal>

      <Modal
        open={dialog === "changes"}
        onClose={() => setDialog(null)}
        title="Request changes"
        description={wf.writer ? `${wf.writer.name} gets your notes and can edit the piece again.` : undefined}
        footer={
          <>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="primary" icon={<RotateCcwIcon className="h-4 w-4" />} loading={busy === "changes"} disabled={dialogText.trim().length < 10} onClick={requestChanges}>
              Send back to writer
            </Button>
          </>
        }
      >
        {(quote || selection) && (
          <div className="mb-3 flex items-start gap-2 rounded border-l-2 border-warn bg-warn-soft/60 px-2 py-1.5 text-[12.5px]">
            <QuoteIcon className="mt-0.5 h-3 w-3 shrink-0 text-warn" />
            <Bn className="line-clamp-3 flex-1 text-ink-2">{quote ?? selection}</Bn>
            {quote ? (
              <button type="button" onClick={() => setQuote(null)} className="text-[12px] font-medium text-muted hover:text-ink">
                Remove
              </button>
            ) : (
              <button type="button" onClick={() => setQuote(selection)} className="text-[12px] font-medium text-brand hover:underline">
                Attach
              </button>
            )}
          </div>
        )}
        <Field label="What needs to change" required help="Be specific: the writer works from these notes. At least 10 characters.">
          {(fid) => <Textarea id={fid} bn rows={7} autoFocus value={dialogText} onChange={(e) => setDialogText(e.target.value)} />}
        </Field>
        <p className="mt-2 text-[12.5px] text-muted">The request goes to the writer in your chat, where they can mark it done.</p>
      </Modal>

      <Modal
        open={dialog === "approve"}
        onClose={() => setDialog(null)}
        title="Approve this piece"
        description="It becomes a draft ready to publish from the CMS. The writer is notified."
        footer={
          <>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="primary" icon={<CheckIcon className="h-4 w-4" />} loading={busy === "approve"} onClick={approve}>
              Approve
            </Button>
          </>
        }
      >
        {data.readiness.length > 0 && (
          <div className="mb-3 rounded-md border border-warn/40 bg-warn-soft/60 p-3 text-[13px]">
            <p className="font-medium text-warn">Needed before it can be published</p>
            <ul className="mt-1 text-ink-2">
              {data.readiness.map((r) => (
                <li key={r.path}>· {r.message}</li>
              ))}
            </ul>
            <p className="mt-1.5 text-[12.5px] text-muted">You can still approve and complete these in the CMS.</p>
          </div>
        )}
        <Field label="Note to the writer" help="Optional.">
          {(fid) => <Textarea id={fid} bn rows={4} value={dialogText} onChange={(e) => setDialogText(e.target.value)} placeholder="Great work…" />}
        </Field>
      </Modal>
    </div>
  );
}
