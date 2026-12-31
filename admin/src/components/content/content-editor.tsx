"use client";

import {
  AlertTriangleIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  CalendarClockIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeOffIcon,
  HistoryIcon,
  ImagePlusIcon,
  PlusIcon,
  RefreshCwIcon,
  SendIcon,
  StarIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AudioField } from "@/components/media/audio-field";
import { ImageField, MediaPicker } from "@/components/media/media-picker";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Bn, Combobox, DropdownMenu, EmptyState, ErrorState, Panel } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock, Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type {
  AudioValue,
  Author,
  Category,
  ContentDetail,
  ContentType,
  ContentTypeDef,
  MediaRef,
  PlacementOptionPage,
  PlacementOptionRoute,
  PlacementOptionSection,
  RichDoc,
  StructureTree,
} from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatDateTime, timeAgo, toLocalInput } from "@/utils/format";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import type { SaveStatus } from "@/components/editor/status-bar";
import { draftKey, readDraft, removeDraft, writeDraft, type DraftBackup } from "./draft-backup";
import { DynamicField, TypeIcon } from "./dynamic-fields";
import { emptyForm, formFromDetail, toPayload, validateForPublish, validateForSave, withTypeDefaults, type ContentForm } from "./form-state";
import { InteractivePanel } from "./interactive-panel";
import { docHasVideo, PlacementSettings, RoutePicker, SectionPicker, SerialPicker } from "./placement-picker";
import { SeoEditor } from "./seo-editor";

/** Text story types that can take a সর্বশেষ serial (mirrors the server's section rules). */
const SERIAL_TYPES: ContentType[] = ["ARTICLE", "OPINION", "ANALYSIS", "FACT_CHECK", "INVESTIGATION", "INVESTIGATIVE_REPORT", "MEDIA_WATCH", "CASE_STUDY", "CHAPTER"];

const STEPS = ["Content type", "Category", "Subcategory", "Route", "Section", "Content", "Preview & publish"] as const;
type Intent = "save" | "draft" | "publish" | "schedule";

const YT = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

/** Which step holds the field an error path points at. */
function stepForPath(path: string): number {
  if (path === "subtype") return 0;
  if (path === "categoryId") return 1;
  if (path === "subcategoryId") return 2;
  if (path.startsWith("placements")) return 4;
  return 5;
}

function Stepper({ step, maxStep, onStep, done }: { step: number; maxStep: number; onStep: (i: number) => void; done: boolean[] }) {
  return (
    <ol className="flex gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1.5 scrollbar-thin" aria-label="Steps">
      {STEPS.map((label, index) => {
        const reachable = index <= maxStep;
        const current = index === step;
        return (
          <li key={label} className="min-w-[120px] flex-1">
            <button
              type="button"
              disabled={!reachable}
              onClick={() => onStep(index)}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] transition-colors",
                current ? "bg-brand text-white" : reachable ? "text-ink-2 hover:bg-paper" : "text-faint",
              )}
            >
              <span
                className={cn(
                  "tnum flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                  current ? "bg-white text-brand" : done[index] ? "bg-ok text-white" : "border border-line",
                )}
              >
                {done[index] && !current ? <CheckIcon className="h-3 w-3" /> : index + 1}
              </span>
              <span className="truncate font-medium">{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function GalleryEditor({ form, setForm }: { form: ContentForm; setForm: (fn: (f: ContentForm) => ContentForm) => void }) {
  const [open, setOpen] = useState(false);
  const rows = form.gallery;
  const set = (index: number, patch: Partial<ContentForm["gallery"][number]>) =>
    setForm((f) => ({ ...f, gallery: f.gallery.map((g, i) => (i === index ? { ...g, ...patch } : g)) }));
  const move = (index: number, dir: -1 | 1) =>
    setForm((f) => {
      const t = index + dir;
      if (t < 0 || t >= f.gallery.length) return f;
      const next = [...f.gallery];
      [next[index], next[t]] = [next[t]!, next[index]!];
      return { ...f, gallery: next };
    });
  return (
    <div className="space-y-3">
      {rows.length === 0 && <p className="text-[13px] text-muted">No gallery images yet.</p>}
      <ul className="space-y-2">
        {rows.map((row, index) => {
          const image = form.images[row.imageId];
          return (
            <li key={`${row.imageId}-${index}`} className="flex gap-3 rounded-md border border-line-soft p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {image ? <img src={image.url} alt="" className="h-20 w-28 shrink-0 rounded object-cover" /> : <div className="h-20 w-28 shrink-0 rounded bg-line-soft" />}
              <div className="grid flex-1 gap-2">
                <Input bn value={row.caption} onChange={(e) => set(index, { caption: e.target.value })} placeholder="Caption" />
                <Input bn value={row.alt} onChange={(e) => set(index, { alt: e.target.value })} placeholder="Alt text" />
              </div>
              <div className="flex flex-col">
                <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUpIcon className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === rows.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDownIcon className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Remove image" onClick={() => setForm((f) => ({ ...f, gallery: f.gallery.filter((_, i) => i !== index) }))}>
                  <XIcon className="h-4 w-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Button size="sm" icon={<ImagePlusIcon className="h-4 w-4" />} onClick={() => setOpen(true)}>
        Add images
      </Button>
      <MediaPicker
        open={open}
        multiple
        onClose={() => setOpen(false)}
        onSelect={(items) =>
          setForm((f) => ({
            ...f,
            images: { ...f.images, ...Object.fromEntries(items.map((i) => [i.id, i])) },
            gallery: [...f.gallery, ...items.map((i) => ({ imageId: i.id, caption: i.caption ?? "", alt: i.alt ?? "" }))],
          }))
        }
      />
    </div>
  );
}

function LinkRows({ rows, onChange, withStyle, errors }: { rows: { label: string; url: string; style?: string }[]; onChange: (r: { label: string; url: string; style?: string }[]) => void; withStyle?: boolean; errors: Record<string, string> }) {
  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="flex flex-wrap items-start gap-2">
          <Input bn className="min-w-40 flex-1" value={row.label} onChange={(e) => onChange(rows.map((r, i) => (i === index ? { ...r, label: e.target.value } : r)))} placeholder="Label" aria-label="Label" />
          <div className="min-w-52 flex-[2]">
            <Input value={row.url} onChange={(e) => onChange(rows.map((r, i) => (i === index ? { ...r, url: e.target.value } : r)))} placeholder="https:// or /path" aria-label="URL" aria-invalid={Boolean(errors[`links.${index}`])} />
            {errors[`links.${index}`] && <p className="mt-1 text-[12px] text-danger">{errors[`links.${index}`]}</p>}
          </div>
          {withStyle && (
            <Select aria-label="Style" className="w-32" value={row.style ?? "primary"} onChange={(e) => onChange(rows.map((r, i) => (i === index ? { ...r, style: e.target.value } : r)))}>
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="link">Text link</option>
            </Select>
          )}
          <Button size="icon" variant="ghost" aria-label="Remove" onClick={() => onChange(rows.filter((_, i) => i !== index))}>
            <XIcon className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button size="sm" variant="ghost" icon={<PlusIcon className="h-4 w-4" />} onClick={() => onChange([...rows, { label: "", url: "", ...(withStyle && { style: "primary" }) }])}>
        Add
      </Button>
    </div>
  );
}

export function ContentEditor({ contentId, initialType }: { contentId?: string; initialType?: ContentType }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { can, user } = useAuth();
  const isNew = !contentId;

  const types = useApi<ContentTypeDef[]>("/cms/content/types");
  const structure = useApi<StructureTree>("/cms/structure");
  const authors = useApi<Author[]>("/cms/authors");
  const detail = useApi<ContentDetail>(contentId ? `/cms/content/${contentId}` : null);

  const [form, setFormState] = useState<ContentForm>(() => emptyForm(initialType ?? null));
  const [saved, setSaved] = useState<string>("");
  const [step, setStep] = useState(isNew ? (initialType ? 1 : 0) : 5);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Intent | "action" | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");
  // Earliest allowed time, captured when the dialog opens.
  const [scheduleMin, setScheduleMin] = useState(0);
  const [options, setOptions] = useState<PlacementOptionPage[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [selectedRoutes, setSelectedRoutes] = useState<string[]>([]);
  const [preview, setPreview] = useState<{ token: string; at: number } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const loadedId = useRef<string | null>(null);
  // Remounts the (uncontrolled) body editor when a different version is loaded.
  const [editorKey, setEditorKey] = useState(0);
  const [autosave, setAutosave] = useState<{ saving: boolean; error: string | null }>({ saving: false, error: null });
  const autosaving = useRef(false);
  // Unsaved edits found in this browser, waiting for "Restore" or "Discard".
  const [backup, setBackup] = useState<DraftBackup | null>(() => (contentId || typeof window === "undefined" ? null : readDraft(draftKey(null, initialType))));

  const setForm = useCallback((fn: (f: ContentForm) => ContentForm) => setFormState(fn), []);
  const def = useMemo(() => types.data?.find((t) => t.type === form.type) ?? null, [types.data, form.type]);

  // Load an existing item into the form once.
  useEffect(() => {
    if (!detail.data || loadedId.current === detail.data.id + detail.data.updatedAt) return;
    loadedId.current = detail.data.id + detail.data.updatedAt;
    const next = formFromDetail(detail.data);
    const savedJson = JSON.stringify(toPayload(next, detail.data.typeDef));
    setFormState(next);
    setEditorKey((k) => k + 1);
    setSelectedRoutes([...new Set(next.placements.map((p) => p.routeId))]);
    setSaved(savedJson);
    const stored = readDraft(draftKey(detail.data.id));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- offers a copy found in localStorage (an external store) once the item loads
    if (stored && JSON.stringify(toPayload(stored.form, detail.data.typeDef)) !== savedJson) setBackup(stored);
    else if (stored) removeDraft(draftKey(detail.data.id));
  }, [detail.data]);

  // Apply type defaults once the definitions are known (new items).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (isNew && def && form.type && !saved) setFormState((f) => withTypeDefaults(f, def));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def?.type]);

  const payload = useMemo(() => (def ? toPayload(form, def) : null), [form, def]);
  const dirty = Boolean(payload) && JSON.stringify(payload) !== saved && (Boolean(form.title) || !isNew);

  const setBody = useCallback((body: RichDoc) => setForm((f) => ({ ...f, body })), [setForm]);
  // The editor's own tidy-up of a loaded body isn't an edit: when the body was
  // unchanged, the tidied version becomes the saved state too (no false "Unsaved changes").
  const rebaseBody = (body: RichDoc) => {
    const savedPayload = saved ? (JSON.parse(saved) as Record<string, unknown>) : null;
    const bodyUnchanged = savedPayload?.body != null && JSON.stringify(savedPayload.body) === JSON.stringify(form.body);
    setFormState((f) => ({ ...f, body }));
    if (savedPayload && bodyUnchanged) setSaved(JSON.stringify({ ...savedPayload, body }));
  };
  const storageKey = draftKey(form.id, initialType);

  // Keep a copy of unsaved edits in this browser (not while a found copy awaits a decision).
  useEffect(() => {
    if (!dirty || backup) return;
    const timer = setTimeout(() => writeDraft(storageKey, { form, base: form.updatedAt, at: Date.now() }), 800);
    return () => clearTimeout(timer);
  }, [form, dirty, backup, storageKey]);

  // Drafts save themselves a few seconds after the last change. Live items
  // wait for "Update", so half-finished edits never reach the site.
  const autosaves = Boolean(form.id) && form.status === "DRAFT";
  const runAutosave = async () => {
    if (!def || !payload || !form.id || autosaving.current) return;
    if (Object.keys(validateForSave(form)).length) return;
    autosaving.current = true;
    setAutosave({ saving: true, error: null });
    const sent = JSON.stringify(payload);
    try {
      const body: Record<string, unknown> = { ...payload, intent: "save", expectedUpdatedAt: form.updatedAt };
      delete body.type;
      if (!can("content.place")) delete body.placements;
      const { data } = await api.patch<ContentDetail>(`/cms/content/${form.id}`, body);
      // Only the version changes: anything typed during the request stays.
      loadedId.current = data.id + data.updatedAt;
      setFormState((f) => ({ ...f, updatedAt: data.updatedAt, status: data.status }));
      setSaved(sent);
      detail.setData(data);
      removeDraft(draftKey(data.id));
      setAutosave({ saving: false, error: null });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.message.includes("while you were editing")) setConflict(error.message);
      setAutosave({ saving: false, error: getErrorMessage(error, "Autosave failed") });
    } finally {
      autosaving.current = false;
    }
  };
  const autosaveRef = useRef(runAutosave);
  useEffect(() => {
    autosaveRef.current = runAutosave;
  });
  const payloadJson = payload ? JSON.stringify(payload) : "";
  useEffect(() => {
    if (!autosaves || !dirty || busy || conflict || backup) return;
    const timer = setTimeout(() => void autosaveRef.current(), 3000);
    return () => clearTimeout(timer);
  }, [payloadJson, autosaves, dirty, busy, conflict, backup]);

  const saveStatus: SaveStatus = autosave.saving || busy === "save" || busy === "draft" ? "saving" : dirty ? (autosave.error ? "error" : "unsaved") : form.id ? "saved" : "idle";

  const restoreBackup = () => {
    if (!backup) return;
    setFormState(backup.form);
    setEditorKey((k) => k + 1);
    setBackup(null);
  };
  const discardBackup = () => {
    removeDraft(storageKey);
    setBackup(null);
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // A video (URL or one embedded in the body) keeps text-only sections, like the সর্বশেষ serials, locked.
  const hasVideo = Boolean(payload?.videoUrl) || (form.type === "ARTICLE" && form.subtype === "video") || docHasVideo(payload?.body);
  // Placement options depend on what the content is.
  const optionKey = JSON.stringify({
    hasVideo,
    type: form.type,
    subtype: form.subtype,
    categoryId: form.categoryId,
    subcategoryId: form.subcategoryId,
    authorId: form.authorId,
    data: payload?.data ?? {},
  });
  useEffect(() => {
    if (!form.type) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    setOptionsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post<PlacementOptionPage[]>("/cms/content/placement-options", {
          ...(form.id && { contentId: form.id }),
          type: form.type,
          subtype: form.subtype || null,
          categoryId: form.categoryId,
          subcategoryId: form.subcategoryId,
          authorId: form.authorId,
          data: payload?.data ?? {},
          hasVideo,
        });
        if (cancelled) return;
        setOptions(data);
        // Placements on routes that no longer apply (e.g. another category's page) are dropped.
        const routeIds = new Set(data.flatMap((p) => p.routes.map((r) => r.id)));
        setFormState((f) => {
          const kept = f.placements.filter((p) => routeIds.has(p.routeId));
          if (kept.length !== f.placements.length) toast.info("Removed placements that no longer apply", "They were on routes of a different category.");
          return kept.length === f.placements.length ? f : { ...f, placements: kept };
        });
        setSelectedRoutes((ids) => ids.filter((id) => routeIds.has(id)));
      } catch (error) {
        if (!cancelled) toast.error("Could not load placement options", getErrorMessage(error));
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionKey]);

  const categories = useMemo(() => structure.data?.categories ?? [], [structure.data]);
  const roots = categories.filter((c) => !c.parentId);
  const descendants = useMemo(() => {
    const out: (Category & { depth: number })[] = [];
    const walk = (parentId: string, depth: number) =>
      categories
        .filter((c) => c.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .forEach((c) => {
          out.push({ ...c, depth });
          walk(c.id, depth + 1);
        });
    if (form.categoryId) walk(form.categoryId, 0);
    return out;
  }, [categories, form.categoryId]);

  const publishErrors = def ? validateForPublish(form, def) : {};
  const done = [
    Boolean(form.type) && (!def?.subtype?.required || Boolean(form.subtype)),
    Boolean(form.categoryId) || def?.core.category === "optional",
    Boolean(form.subcategoryId) || descendants.length === 0 || step > 2,
    selectedRoutes.length > 0,
    form.placements.length > 0,
    Object.keys(publishErrors).length === 0,
    form.status === "PUBLISHED" || form.status === "SCHEDULED",
  ];
  const maxStep = !form.type ? 0 : def?.subtype?.required && !form.subtype ? 0 : 6;

  const setData = (key: string, value: unknown) => setForm((f) => ({ ...f, data: { ...f.data, [key]: value } }));
  const addImage = (image: MediaRef) => setForm((f) => ({ ...f, images: { ...f.images, [image.id]: image } }));

  // ─── Save / publish ────────────────────────────────────────────────────────

  const save = async (intent: Intent, scheduledAt?: string) => {
    if (!def || !payload) return;
    const live = form.status === "PUBLISHED" || form.status === "SCHEDULED";
    const basic = validateForSave(form);
    const needsFull = intent === "publish" || intent === "schedule" || (intent === "save" && live);
    const full = needsFull ? publishErrors : {};
    const all = { ...basic, ...full };
    setErrors(all);
    if (Object.keys(all).length) {
      const first = Object.keys(all)[0]!;
      setStep(stepForPath(first));
      toast.error(needsFull ? "Complete the required fields first" : "Fix the highlighted fields", `${Object.keys(all).length} field${Object.keys(all).length === 1 ? "" : "s"} need attention.`);
      return;
    }
    setBusy(intent);
    setConflict(null);
    try {
      const body: Record<string, unknown> = { ...payload, intent: intent === "save" && !form.id ? "draft" : intent };
      if (!can("content.place")) delete body.placements;
      if (intent === "schedule") body.scheduledAt = scheduledAt;
      let result: ContentDetail;
      if (!form.id) {
        result = (await api.post<ContentDetail>("/cms/content", body)).data;
      } else {
        delete body.type;
        result = (await api.patch<ContentDetail>(`/cms/content/${form.id}`, { ...body, expectedUpdatedAt: form.updatedAt })).data;
      }
      const next = formFromDetail(result);
      setFormState(next);
      setSaved(JSON.stringify(toPayload(next, result.typeDef)));
      loadedId.current = result.id + result.updatedAt;
      removeDraft(storageKey);
      removeDraft(draftKey(result.id));
      setAutosave({ saving: false, error: null });
      if (form.id) detail.setData(result);
      const verb = { save: "Saved", draft: form.status === "PUBLISHED" ? "Unpublished" : "Draft saved", publish: "Published", schedule: "Scheduled" }[intent];
      toast.success(verb, intent === "schedule" && result.scheduledAt ? `Goes live ${formatDateTime(result.scheduledAt)}` : undefined);
      setScheduleOpen(false);
      if (!form.id) router.replace(`/admin/content/edit/${result.id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409 && error.message.includes("while you were editing")) setConflict(error.message);
        const fieldErrors = error.fieldErrors;
        setErrors(fieldErrors);
        const first = Object.keys(fieldErrors)[0];
        if (first) setStep(stepForPath(first));
        toast.error(error.message, Object.values(fieldErrors).slice(0, 3).join(" · ") || undefined);
      } else toast.error("Could not save", getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  // Ctrl/⌘+S saves, like the main button (Save draft, or Update for live items).
  const shortcutSave = useRef<() => void>(() => undefined);
  useEffect(() => {
    shortcutSave.current = () => {
      if (busy || !def || form.status === "ARCHIVED") return;
      const isLive = form.status === "PUBLISHED" || form.status === "SCHEDULED";
      if (isLive && !can("content.publish")) return;
      void save(isLive ? "save" : "draft");
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        shortcutSave.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const action = async (path: string, message: string, after?: (d: ContentDetail) => void) => {
    if (!form.id) return;
    setBusy("action");
    try {
      const { data } = await api.post<ContentDetail>(`/cms/content/${form.id}/${path}`);
      if (after) after(data);
      else {
        const next = formFromDetail(data);
        setFormState(next);
        setSaved(JSON.stringify(toPayload(next, data.typeDef)));
      }
      toast.success(message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!form.id) return;
    const ok = await confirm({
      title: "Delete this content?",
      message: (
        <>
          <Bn className="font-semibold">{form.title}</Bn> and all its placements will be removed from the site. This cannot be undone.
        </>
      ),
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/cms/content/${form.id}`);
      setSaved(JSON.stringify(payload));
      toast.success("Content deleted");
      router.replace("/admin/content");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const loadPreview = async () => {
    if (!payload) return;
    setPreviewLoading(true);
    try {
      const { data } = await api.post<{ token: string }>("/cms/content/preview", { ...payload, ...(form.id && { id: form.id }) });
      setPreview({ token: data.token, at: Date.now() });
    } catch (error) {
      toast.error("Preview failed", getErrorMessage(error));
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (step === 6 && !preview) void loadPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // ─── Placement helpers ─────────────────────────────────────────────────────

  const toggleRoute = (route: PlacementOptionRoute) => {
    setSelectedRoutes((ids) => (ids.includes(route.id) ? ids.filter((id) => id !== route.id) : [...ids, route.id]));
    if (selectedRoutes.includes(route.id)) setForm((f) => ({ ...f, placements: f.placements.filter((p) => p.routeId !== route.id) }));
  };
  const toggleSection = (route: PlacementOptionRoute, section: PlacementOptionSection) =>
    setForm((f) => {
      const exists = f.placements.some((p) => p.routeId === route.id && p.sectionId === section.id);
      return {
        ...f,
        placements: exists
          ? f.placements.filter((p) => !(p.routeId === route.id && p.sectionId === section.id))
          : [...f.placements, { routeId: route.id, sectionId: section.id, order: 0, isPinned: true, isVisible: true, startsAt: null, endsAt: null }],
      };
    });

  // ─── সর্বশেষ serial ─────────────────────────────────────────────────────────
  const serialSections = options.flatMap((p) => p.routes.flatMap((r) => r.sections.filter((s) => s.slots)));
  const serialLocked = hasVideo && form.type && SERIAL_TYPES.includes(form.type) ? "This story has a video, so it can't take a সর্বশেষ serial. Remove the video to give it one." : null;
  const serialAvailable =
    serialSections.some((s) => s.eligible) ||
    (serialLocked !== null && serialSections.length > 0) ||
    form.placements.some((p) => serialSections.some((s) => s.id === p.sectionId));

  // ─── Render ────────────────────────────────────────────────────────────────

  if (types.error || structure.error || detail.error) {
    return <ErrorState message={types.error ?? structure.error ?? detail.error!} onRetry={() => void Promise.all([types.reload(), structure.reload(), detail.reload()])} />;
  }
  if (!types.data || !structure.data || (contentId && !detail.data)) return <LoadingBlock rows={8} />;

  const status = form.status;
  const live = status === "PUBLISHED" || status === "SCHEDULED";
  const viewUrl = form.id && def?.detailPath && status === "PUBLISHED" ? `${env.siteUrl}${def.detailPath.replace(":slug", encodeURIComponent(form.slug))}` : null;
  const canPublish = can("content.publish");
  const category = categories.find((c) => c.id === form.categoryId);
  const subcategory = categories.find((c) => c.id === form.subcategoryId);
  const authorOptions = (authors.data ?? []).filter((a) => a.isActive || a.id === form.authorId).map((a) => ({ value: a.id, label: a.name, hint: a.column ?? a.designation ?? undefined }));
  const youtubeId = YT.exec(form.videoUrl)?.[1];

  const header = (
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <Link href="/admin/content" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">
          <ArrowLeftIcon className="h-3.5 w-3.5" /> Content
        </Link>
        <h1 className="flex flex-wrap items-center gap-2 text-[21px] font-semibold leading-tight">
          {isNew ? "Create content" : <Bn className="text-[23px] font-bold">{form.title || "Untitled"}</Bn>}
          {status && <StatusBadge status={status} />}
          {form.isFeatured && (
            <Badge tone="warn">
              <StarIcon className="h-3 w-3" /> Featured
            </Badge>
          )}
          {dirty && <Badge tone="outline">Unsaved changes</Badge>}
        </h1>
        {!isNew && (
          <p className="mt-1 text-[12.5px] text-muted">
            {def?.label} · updated {timeAgo(detail.data!.updatedAt)} by {detail.data!.updatedBy?.name ?? "someone"}
            {status === "SCHEDULED" && form.scheduledAt && ` · goes live ${formatDateTime(form.scheduledAt)}`}
          </p>
        )}
      </div>
      {def && (
        <div className="flex flex-wrap items-center gap-2">
          {viewUrl && (
            <a href={viewUrl} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-brand hover:bg-brand-soft">
              <ExternalLinkIcon className="h-4 w-4" /> View on site
            </a>
          )}
          {status === "ARCHIVED" ? (
            canPublish && (
              <Button variant="primary" loading={busy === "action"} icon={<ArchiveRestoreIcon className="h-4 w-4" />} onClick={() => action("restore", "Restored to drafts")}>
                Restore to drafts
              </Button>
            )
          ) : live ? (
            <>
              {status === "SCHEDULED" && canPublish && (
                <Button loading={busy === "publish"} onClick={() => save("publish")}>
                  Publish now
                </Button>
              )}
              <Button variant="primary" loading={busy === "save"} disabled={!canPublish} title={canPublish ? undefined : "Editing live content needs publish permission"} onClick={() => save("save")}>
                Update
              </Button>
            </>
          ) : (
            <>
              <Button loading={busy === "draft" || (busy === "save" && !form.id)} onClick={() => save("draft")}>
                Save draft
              </Button>
              {canPublish && (
                <>
                  <Button
                    icon={<CalendarClockIcon className="h-4 w-4" />}
                    onClick={() => {
                      const now = Date.now();
                      setScheduleMin(now + 60_000);
                      setScheduleAt(toLocalInput(new Date(now + 3600_000)));
                      setScheduleOpen(true);
                    }}
                  >
                    Schedule
                  </Button>
                  <Button variant="primary" icon={<SendIcon className="h-4 w-4" />} loading={busy === "publish"} onClick={() => save("publish")}>
                    Publish
                  </Button>
                </>
              )}
            </>
          )}
          {form.id && (
            <DropdownMenu
              actions={[
                { label: "Unpublish (back to drafts)", icon: <EyeOffIcon />, hidden: !live || !canPublish, onSelect: () => save("draft") },
                { label: "Archive", icon: <ArchiveIcon />, hidden: status === "ARCHIVED" || !canPublish, onSelect: () => action("archive", "Archived") },
                {
                  label: "Duplicate as draft",
                  icon: <CopyIcon />,
                  hidden: !can("content.create"),
                  onSelect: () => action("duplicate", "Copy created", (d) => router.push(`/admin/content/edit/${d.id}`)),
                },
                { label: "Delete", icon: <Trash2Icon />, danger: true, hidden: !can("content.delete"), onSelect: remove },
              ]}
            />
          )}
        </div>
      )}
    </div>
  );

  return (
    <div>
      {header}
      {conflict && (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-md border border-warn/40 bg-warn-soft px-4 py-3 text-[13.5px] text-warn">
          <span className="flex items-center gap-2">
            <AlertTriangleIcon className="h-4 w-4" /> {conflict}
          </span>
          <Button
            size="sm"
            icon={<RefreshCwIcon className="h-3.5 w-3.5" />}
            onClick={() => {
              loadedId.current = null;
              setConflict(null);
              void detail.reload();
            }}
          >
            Load latest
          </Button>
        </div>
      )}
      {backup && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand/30 bg-brand-soft px-4 py-3 text-[13.5px] text-brand">
          <span className="flex items-center gap-2">
            <HistoryIcon className="h-4 w-4 shrink-0" />
            <span>
              Unsaved changes from {formatDateTime(new Date(backup.at))} were found in this browser.
              {backup.base && form.updatedAt && backup.base !== form.updatedAt && " This item has been saved since then — restoring replaces the newer version."}
            </span>
          </span>
          <span className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={discardBackup}>
              Discard
            </Button>
            <Button size="sm" variant="primary" onClick={restoreBackup}>
              Restore
            </Button>
          </span>
        </div>
      )}
      <Stepper step={step} maxStep={maxStep} onStep={setStep} done={done} />

      <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {/* Step 1: type */}
          {step === 0 && (
            <Panel title="What are you publishing?" description="Each type has its own fields and can only go to the sections built for it.">
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {types.data.map((t) => {
                  const selected = form.type === t.type;
                  return (
                    <button
                      key={t.type}
                      type="button"
                      disabled={!isNew && !selected}
                      onClick={() => {
                        if (!isNew) return;
                        setFormState((f) => withTypeDefaults({ ...emptyForm(t.type), title: f.title }, t));
                        setSelectedRoutes([]);
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-md border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        selected ? "border-brand bg-brand-soft" : "border-line hover:border-brand/60",
                      )}
                    >
                      <TypeIcon name={t.icon} className={cn("h-5 w-5 shrink-0", selected ? "text-brand" : "text-muted")} />
                      <span className="min-w-0">
                        <span className="flex items-baseline gap-2">
                          <span className="text-[14px] font-semibold">{t.label}</span>
                          <Bn className="text-[14px] text-muted">{t.labelBn}</Bn>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {!isNew && <p className="mt-3 text-[12.5px] text-muted">The type of saved content cannot change. Duplicate it into a new item instead.</p>}
              {def?.subtype && (
                <div className="mt-5 max-w-sm">
                  <Field label={def.subtype.label} required={def.subtype.required} error={errors.subtype} help="Decides which tab of the page it appears under.">
                    {(id, d) => (
                      <Select id={id} aria-describedby={d} value={form.subtype} onChange={(e) => setForm((f) => ({ ...f, subtype: e.target.value }))} aria-invalid={Boolean(errors.subtype)}>
                        <option value="">Choose…</option>
                        {def.subtype!.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>
              )}
            </Panel>
          )}

          {/* Step 2: category */}
          {step === 1 && def && (
            <Panel title="Main category" description={`One of the site's ${roots.length} categories (বিষয়). ${def.core.category === "required" ? "Required for this type." : "Optional for this type."}`}>
              <div className="max-w-md">
                <Field label="Category" required={def.core.category === "required"} error={errors.categoryId}>
                  {(id) => (
                    <Combobox
                      id={id}
                      bn
                      clearable={def.core.category !== "required"}
                      invalid={Boolean(errors.categoryId)}
                      value={form.categoryId}
                      onChange={(value) => setForm((f) => ({ ...f, categoryId: value, subcategoryId: null }))}
                      placeholder="Search the categories"
                      options={roots
                        .slice()
                        .sort((a, b) => a.order - b.order)
                        .map((c) => ({ value: c.id, label: c.name, hint: `${c.contentCount} items${c.isActive ? "" : " · inactive"}` }))}
                    />
                  )}
                </Field>
              </div>
              <ul className="mt-5 flex flex-wrap gap-1.5">
                {roots
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, categoryId: f.categoryId === c.id && def.core.category !== "required" ? null : c.id, subcategoryId: null }))}
                        className={cn("rounded-full border px-3 py-1 font-bn text-[14px]", form.categoryId === c.id ? "border-brand bg-brand text-white" : "border-line hover:border-brand/60")}
                      >
                        {c.name}
                      </button>
                    </li>
                  ))}
              </ul>
            </Panel>
          )}

          {/* Step 3: subcategory */}
          {step === 2 && (
            <Panel title="Subcategory" description={category ? `Subcategories of ${category.name}. Only ones under the chosen category are offered.` : "Choose a main category first."}>
              {!category ? (
                <EmptyState title="No main category chosen" action={<Button onClick={() => setStep(1)}>Choose a category</Button>} />
              ) : descendants.length === 0 ? (
                <EmptyState
                  title={`${category.name} has no subcategories`}
                  description="You can skip this step, or add subcategories in Website structure."
                  action={can("structure.manage") && <Link className="text-sm font-medium text-brand hover:underline" href={`/admin/categories/${category.id}`}>Add a subcategory</Link>}
                />
              ) : (
                <div role="radiogroup" aria-label="Subcategory" className="space-y-1">
                  {[{ id: null as string | null, name: "No subcategory", depth: 0, contentCount: 0 }, ...descendants].map((c) => (
                    <label key={c.id ?? "none"} style={{ paddingLeft: 12 + c.depth * 20 }} className={cn("flex cursor-pointer items-center gap-3 rounded-md border py-2 pr-3", form.subcategoryId === c.id ? "border-brand bg-brand-soft" : "border-transparent hover:bg-paper")}>
                      <input type="radio" name="subcategory" checked={form.subcategoryId === c.id} onChange={() => setForm((f) => ({ ...f, subcategoryId: c.id }))} className="accent-[var(--brand)]" />
                      <Bn className="text-[15px]">{c.name}</Bn>
                      {c.id && <span className="ml-auto text-[12px] text-muted">{c.contentCount} items</span>}
                    </label>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {/* Step 4: routes */}
          {step === 3 && (
            <Panel
              title="Where on the site?"
              description="Pick the pages and tabs this should appear on. Routes that can't show this content are locked, with the reason."
              actions={optionsLoading && <Spinner className="h-4 w-4 text-muted" />}
            >
              {!can("content.place") ? (
                <p className="text-[13.5px] text-muted">Your role cannot change placements. An editor will place this content.</p>
              ) : (
                <RoutePicker pages={options} selectedRouteIds={selectedRoutes} onToggle={toggleRoute} />
              )}
            </Panel>
          )}

          {/* Step 5: sections */}
          {step === 4 && (
            <>
              <Panel title="Which section?" description="Each map shows the real sections of that page, top to bottom. Click a section to place this content there." actions={optionsLoading && <Spinner className="h-4 w-4 text-muted" />}>
                <SectionPicker pages={options} selectedRouteIds={selectedRoutes} placements={form.placements} onToggle={toggleSection} />
              </Panel>
              <Panel title="Placement settings" description="New placements are pinned to the top. Lower positions show first among pinned items.">
                <PlacementSettings pages={options} placements={form.placements} onChange={(placements) => setForm((f) => ({ ...f, placements }))} />
                {errors.placements && <p className="mt-2 text-[12.5px] text-danger">{errors.placements}</p>}
                {Object.entries(errors)
                  .filter(([k]) => k.startsWith("placements."))
                  .map(([k, v]) => (
                    <p key={k} className="mt-1 text-[12.5px] text-danger">
                      {v}
                    </p>
                  ))}
              </Panel>
            </>
          )}

          {/* Step 6: the content itself */}
          {step === 5 && def && (
            <>
              <Panel title={`${def.label} details`} description={def.description}>
                <div className="space-y-4">
                  <Field label={def.core.titleLabel} required error={errors.title}>
                    {(id, d) => (
                      <Textarea
                        id={id}
                        bn
                        rows={2}
                        aria-describedby={d}
                        aria-invalid={Boolean(errors.title)}
                        value={form.title}
                        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value.replace(/\n/g, " ") }))}
                        className="text-[20px] font-semibold leading-snug"
                        placeholder="শিরোনাম লিখুন"
                      />
                    )}
                  </Field>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Slug" error={errors.slug} help={def.detailPath ? `URL: ${def.detailPath.replace(":slug", form.slug || "…")}` : "Used as the item's identifier."}>
                      {(id, d) => <Input id={id} aria-describedby={d} value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="Generated from the title" className="font-mono text-[13px]" />}
                    </Field>
                    {def.subtype && (
                      <Field label={def.subtype.label} required={def.subtype.required} error={errors.subtype}>
                        {(id) => (
                          <Select id={id} value={form.subtype} onChange={(e) => setForm((f) => ({ ...f, subtype: e.target.value }))}>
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
                  </div>
                  {def.core.subtitle && (
                    <Field label={def.core.subtitle.label} help={def.core.subtitle.help}>
                      {(id) => <Input id={id} bn value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />}
                    </Field>
                  )}
                  {def.core.excerpt && (
                    <Field label={def.core.excerpt.label} required={def.core.excerpt.required} help={def.core.excerpt.help} error={errors.excerpt}>
                      {(id, d) => <Textarea id={id} bn rows={3} aria-describedby={d} aria-invalid={Boolean(errors.excerpt)} value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} />}
                    </Field>
                  )}
                  {def.core.description && (
                    <Field label={def.core.description.label} required={def.core.description.required} help={def.core.description.help} error={errors.description}>
                      {(id, d) => <Textarea id={id} bn rows={5} aria-describedby={d} aria-invalid={Boolean(errors.description)} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />}
                    </Field>
                  )}
                  {def.core.author !== "none" && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {def.core.author !== "text" && (
                        <Field label="Author" required={def.core.author === "profile-required"} error={errors.authorId} help={def.core.author === "either" ? "Pick a profile, or type a byline instead." : undefined}>
                          {(id) => <Combobox id={id} bn clearable value={form.authorId} onChange={(v) => setForm((f) => ({ ...f, authorId: v }))} options={authorOptions} placeholder="Choose an author" invalid={Boolean(errors.authorId)} />}
                        </Field>
                      )}
                      {(def.core.author === "text" || def.core.author === "either") && (
                        <Field label="Byline" help="Free text, e.g. a reporter without a profile.">
                          {(id) => <Input id={id} bn value={form.authorName} onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))} disabled={Boolean(form.authorId)} />}
                        </Field>
                      )}
                    </div>
                  )}
                  <Field label="Tags" help="Separate with commas.">
                    {(id) => (
                      <Input
                        id={id}
                        bn
                        defaultValue={form.tags.join(", ")}
                        key={form.id ?? "new"}
                        onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }))}
                      />
                    )}
                  </Field>
                </div>
              </Panel>

              {def.core.body && (
                <Panel
                  title={def.core.body.label}
                  description={autosaves ? "Changes to this draft are saved automatically. Use + beside a block to add images, videos, tables and more." : "Use + beside a block to add images, videos, tables and more. Select text for quick formatting."}
                >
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
                </Panel>
              )}

              {def.core.body && (
                <InteractivePanel
                  value={form.interactive ?? null}
                  onChange={(interactive) => setForm((f) => ({ ...f, interactive }))}
                  canEdit={user?.role === "ADMIN"}
                  live={live}
                  getPreviewUrl={async () => {
                    const { data } = await api.post<{ token: string }>("/cms/content/preview", {
                      ...payload,
                      ...(form.id && { id: form.id }),
                      ...(form.interactive && { interactive: { packageId: form.interactive.packageId, enabled: true } }),
                    });
                    return `${env.siteUrl}/preview?token=${data.token}`;
                  }}
                />
              )}

              {(def.core.featuredImage !== "none" || def.core.thumbnail || def.core.video !== "none") && (
                <Panel title="Media">
                  <div className="grid gap-5 lg:grid-cols-2">
                    {def.core.featuredImage !== "none" && (
                      <div className="space-y-3">
                        <Field label={def.core.featuredImageLabel} required={def.core.featuredImage === "required"} error={errors.featuredImageId}>
                          {() => (
                            <ImageField
                              value={form.featuredImageId ? (form.images[form.featuredImageId] ?? null) : null}
                              onChange={(img) => {
                                if (img) addImage(img);
                                setForm((f) => ({ ...f, featuredImageId: img?.id ?? null, featuredImageAlt: f.featuredImageAlt || img?.alt || "" }));
                              }}
                              invalid={Boolean(errors.featuredImageId)}
                            />
                          )}
                        </Field>
                        <Input bn aria-label="Image alt text" placeholder="Alt text (describe the image)" value={form.featuredImageAlt} onChange={(e) => setForm((f) => ({ ...f, featuredImageAlt: e.target.value }))} />
                        <Input bn aria-label="Image caption" placeholder="Caption, e.g. ছবি: আবহ" value={form.featuredImageCaption} onChange={(e) => setForm((f) => ({ ...f, featuredImageCaption: e.target.value }))} />
                      </div>
                    )}
                    <div className="space-y-4">
                      {def.core.thumbnail && (
                        <Field label="Thumbnail" help="Optional square-ish crop for small cards. Defaults to the featured image.">
                          {() => (
                            <div className="max-w-[220px]">
                              <ImageField
                                value={form.thumbnailId ? (form.images[form.thumbnailId] ?? null) : null}
                                onChange={(img) => {
                                  if (img) addImage(img);
                                  setForm((f) => ({ ...f, thumbnailId: img?.id ?? null }));
                                }}
                                aspect="aspect-[4/3]"
                              />
                            </div>
                          )}
                        </Field>
                      )}
                      {def.core.video !== "none" && (
                        <Field label="Video URL" required={def.core.video === "required"} error={errors.videoUrl} help="YouTube links play in the site's player.">
                          {(id, d) => (
                            <div className="space-y-2">
                              <Input id={id} type="url" aria-describedby={d} aria-invalid={Boolean(errors.videoUrl)} value={form.videoUrl} onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))} placeholder="https://www.youtube.com/watch?v=…" />
                              {youtubeId && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`} alt="YouTube thumbnail" className="w-48 rounded border border-line" />
                              )}
                            </div>
                          )}
                        </Field>
                      )}
                    </div>
                  </div>
                </Panel>
              )}

              {def.core.gallery && (
                <Panel title={def.core.gallery.label} description={def.core.gallery.help}>
                  <GalleryEditor form={form} setForm={setForm} />
                </Panel>
              )}

              {def.fields.some((f) => f.kind === "audio") && (
                <Panel title="Audio" description="Upload a narration or podcast. Readers get a player on the page to listen to it.">
                  <div className="space-y-4">
                    {def.fields
                      .filter((f) => f.kind === "audio")
                      .map((field) => (
                        <div key={field.key}>
                          <AudioField
                            id={`data-${field.key}`}
                            value={form.data[field.key] && typeof form.data[field.key] === "object" ? (form.data[field.key] as AudioValue) : null}
                            onChange={(v) => setData(field.key, v)}
                            invalid={Boolean(errors[`data.${field.key}`])}
                          />
                          {errors[`data.${field.key}`] && <p className="mt-2 text-[12.5px] text-danger">{errors[`data.${field.key}`]}</p>}
                        </div>
                      ))}
                  </div>
                </Panel>
              )}

              {def.fields.some((f) => f.kind !== "audio") && (
                <Panel title={`${def.labelBn} fields`} description="Fields specific to this content type.">
                  <div className="grid gap-4 md:grid-cols-2">
                    {def.fields.filter((f) => f.kind !== "audio").map((field) => (
                      <div key={field.key} className={cn(["textarea", "stringList", "objectList"].includes(field.kind) && "md:col-span-2")}>
                        <DynamicField field={field} data={form.data} onChange={setData} images={form.images} onImage={addImage} error={errors[`data.${field.key}`]} />
                      </div>
                    ))}
                  </div>
                </Panel>
              )}

              {(def.core.links || def.core.ctas) && (
                <Panel title="Links and buttons">
                  <div className="grid gap-6 lg:grid-cols-2">
                    {def.core.links && (
                      <div>
                        <p className="mb-2 text-[13px] font-medium text-ink-2">External links</p>
                        <LinkRows rows={form.links} onChange={(links) => setForm((f) => ({ ...f, links: links.map((l) => ({ label: l.label, url: l.url })) }))} errors={errors} />
                      </div>
                    )}
                    {def.core.ctas && (
                      <div>
                        <p className="mb-2 text-[13px] font-medium text-ink-2">Call-to-action buttons</p>
                        <LinkRows rows={form.ctas} withStyle onChange={(ctas) => setForm((f) => ({ ...f, ctas: ctas.map((c) => ({ label: c.label, url: c.url, style: c.style ?? "primary" })) }))} errors={{}} />
                      </div>
                    )}
                  </div>
                </Panel>
              )}

              <Panel title="SEO" description="How this item appears in search results and social shares.">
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
              </Panel>
            </>
          )}

          {/* Step 7: preview & publish */}
          {step === 6 && def && (
            <>
              <Panel
                title="Preview"
                description={def.detailPath ? "Rendered by the website itself, with your unsaved changes." : "Banners have no page of their own; preview them in their sections after publishing."}
                actions={
                  <Button size="sm" icon={<RefreshCwIcon className="h-3.5 w-3.5" />} loading={previewLoading} onClick={loadPreview}>
                    Refresh
                  </Button>
                }
                bodyClassName="p-0"
              >
                {preview && def.detailPath ? (
                  <iframe key={preview.at} title="Preview" src={`${env.siteUrl}/preview?token=${preview.token}`} className="h-[70vh] w-full rounded-b-lg bg-white" />
                ) : (
                  <div className="p-6 text-center text-[13px] text-muted">{previewLoading ? "Building the preview…" : "No preview available."}</div>
                )}
              </Panel>
              <Panel title="Before you publish">
                <ul className="space-y-1.5 text-[13.5px]">
                  {Object.keys(publishErrors).length === 0 ? (
                    <li className="flex items-center gap-2 text-ok">
                      <CheckIcon className="h-4 w-4" /> All required fields are complete.
                    </li>
                  ) : (
                    Object.entries(publishErrors).map(([key, message]) => (
                      <li key={key} className="flex items-center gap-2 text-warn">
                        <AlertTriangleIcon className="h-4 w-4" />
                        <button type="button" className="hover:underline" onClick={() => setStep(stepForPath(key))}>
                          {message}
                        </button>
                      </li>
                    ))
                  )}
                  <li className={cn("flex items-center gap-2", form.placements.length ? "text-ok" : "text-muted")}>
                    {form.placements.length ? <CheckIcon className="h-4 w-4" /> : <AlertTriangleIcon className="h-4 w-4" />}
                    {form.placements.length
                      ? `Placed in ${form.placements.length} section${form.placements.length === 1 ? "" : "s"}.`
                      : "Not placed in any section: it will appear only where sections fill automatically."}
                  </li>
                </ul>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <Field label="Publish date shown on the site" help="Leave empty to use the moment you publish.">
                    {(id) => <Input id={id} type="datetime-local" value={toLocalInput(form.publishedAt)} onChange={(e) => setForm((f) => ({ ...f, publishedAt: e.target.value ? new Date(e.target.value).toISOString() : null }))} />}
                  </Field>
                  <div className="pt-6">
                    <Switch checked={form.isFeatured} onChange={(v) => setForm((f) => ({ ...f, isFeatured: v }))} label="Featured" description="Marks the item as featured in lists and the dashboard." />
                  </div>
                </div>
              </Panel>
            </>
          )}

          <div className="flex justify-between">
            <Button disabled={step === 0} icon={<ArrowLeftIcon className="h-4 w-4" />} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </Button>
            {step < 6 && (
              <Button variant="subtle" disabled={step + 1 > maxStep} onClick={() => setStep((s) => s + 1)}>
                Next: {STEPS[step + 1]}
              </Button>
            )}
          </div>
        </div>

        {/* Summary rail */}
        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Panel title="Summary" bodyClassName="p-0">
            <dl className="divide-y divide-line-soft text-[13px]">
              {(
                [
                  ["Type", def ? `${def.label} · ${def.labelBn}` : "Not chosen", 0],
                  ["Format", def?.subtype ? (def.subtype.options.find((o) => o.value === form.subtype)?.label ?? "Not chosen") : null, 0],
                  ["Category", category?.name ?? "None", 1],
                  ["Subcategory", subcategory?.name ?? "None", 2],
                  ["Routes", selectedRoutes.length ? `${selectedRoutes.length} selected` : "None", 3],
                  ["Sections", form.placements.length ? `${form.placements.length} placements` : "None", 4],
                ] as [string, ReactNode, number][]
              )
                .filter(([, v]) => v !== null)
                .map(([label, value, target]) => (
                  <div key={label} className="flex items-center justify-between gap-3 px-4 py-2">
                    <dt className="text-muted">{label}</dt>
                    <dd className="min-w-0 truncate text-right">
                      <button type="button" className="font-bn text-[14px] hover:text-brand disabled:hover:text-inherit" disabled={target > maxStep} onClick={() => setStep(target)}>
                        {value}
                      </button>
                    </dd>
                  </div>
                ))}
            </dl>
          </Panel>
          {can("content.place") && serialAvailable && (
            <Panel title="সর্বশেষ — serial" description="Its place in the home সর্বশেষ list, beside the lead. Text stories only, without video.">
              <SerialPicker
                pages={options}
                placements={form.placements}
                locked={serialLocked}
                onChange={(placements, routeId) => {
                  setForm((f) => ({ ...f, placements }));
                  setSelectedRoutes((ids) => (ids.includes(routeId) ? ids : [...ids, routeId]));
                }}
              />
            </Panel>
          )}
          {form.placements.length > 0 && (
            <Panel title="Appears in" bodyClassName="p-0">
              <ul className="divide-y divide-line-soft">
                {form.placements.map((p) => {
                  const page = options.find((pg) => pg.routes.some((r) => r.id === p.routeId));
                  const route = page?.routes.find((r) => r.id === p.routeId);
                  const section = route?.sections.find((s) => s.id === p.sectionId);
                  return (
                    <li key={`${p.routeId}:${p.sectionId}`} className="px-4 py-2 text-[12.5px]">
                      <Bn className="block truncate text-[13.5px]">{route ? `${page!.title} › ${route.label}` : "…"}</Bn>
                      <span className="text-muted">
                        {section?.name ?? "…"}
                        {section?.slots ? ` · serial ${p.order + 1}` : p.isPinned && " · pinned"}
                        {!p.isVisible && " · hidden"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
          {!isNew && detail.data && (
            <Panel title="History" bodyClassName="px-4 py-3 text-[12.5px] text-muted space-y-1">
              <p>Created {formatDateTime(detail.data.createdAt)} by {detail.data.createdBy?.name ?? "import"}</p>
              <p>Last saved {formatDateTime(detail.data.updatedAt)}</p>
              {detail.data.publishedAt && <p>Publish date {formatDateTime(detail.data.publishedAt)}</p>}
              <Link className="font-medium text-brand hover:underline" href={`/admin/activity-logs?entityId=${detail.data.id}`}>
                See all changes
              </Link>
            </Panel>
          )}
        </aside>
      </div>

      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        size="sm"
        title="Schedule publishing"
        description="The item goes live automatically at this time."
        footer={
          <>
            <Button onClick={() => setScheduleOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              loading={busy === "schedule"}
              disabled={!scheduleAt || new Date(scheduleAt).getTime() < scheduleMin}
              onClick={() => save("schedule", new Date(scheduleAt).toISOString())}
            >
              Schedule
            </Button>
          </>
        }
      >
        <Field label="Publish at" help="Your local time." error={scheduleAt && new Date(scheduleAt).getTime() < scheduleMin ? "Pick a time at least a minute from now" : undefined}>
          {(id) => <Input id={id} type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />}
        </Field>
      </Modal>
    </div>
  );
}
