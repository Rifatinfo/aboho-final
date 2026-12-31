"use client";

import { ExternalLinkIcon, EyeIcon, MonitorIcon, RefreshCwIcon, SmartphoneIcon, SparklesIcon, Trash2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/field";
import { Panel } from "@/components/ui/kit";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import { MAX_INTERACTIVE_SIZE_MB } from "@/constants/api-endpoints";
import { getErrorMessage, uploadWithProgress } from "@/lib/api-client";
import type { InteractiveValue } from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatBytes, formatDateTime } from "@/utils/format";

const ACCEPT = [".zip", ".js", ".mjs"];

function check(file: File): string | null {
  if (!ACCEPT.some((ext) => file.name.toLowerCase().endsWith(ext))) return "Choose a .zip or .js file.";
  if (file.size > MAX_INTERACTIVE_SIZE_MB * 1024 * 1024) return `This file is ${formatBytes(file.size)}. It must be ${MAX_INTERACTIVE_SIZE_MB} MB or smaller.`;
  return null;
}

/**
 * This article's own animation: upload the .zip or .js made for it, preview it
 * on the real page, and switch it on or off. Administrators only (the API
 * enforces it); others see whether the article has one.
 */
export function InteractivePanel({
  value,
  onChange,
  canEdit,
  live,
  getPreviewUrl,
}: {
  value: InteractiveValue | null;
  onChange: (value: InteractiveValue | null) => void;
  canEdit: boolean;
  /** The article is on the site: changes wait for "Update". */
  live: boolean;
  /** Builds a preview of the unsaved article with the animation running. */
  getPreviewUrl: () => Promise<string>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ name: string; value: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => () => abort.current?.abort(), []);

  if (!canEdit && !value) return null;

  const upload = async (file: File) => {
    const problem = check(file);
    setError(problem);
    if (problem) return;
    const controller = new AbortController();
    abort.current = controller;
    setProgress({ name: file.name, value: 0 });
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await uploadWithProgress<Omit<InteractiveValue, "enabled">>("/cms/content/interactive", form, {
        signal: controller.signal,
        onProgress: (p) => setProgress((u) => (u ? { ...u, value: p } : u)),
      });
      // A new file always starts switched off, so it can be previewed first.
      onChange({ ...data, enabled: false });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setError(getErrorMessage(err, "The upload failed. Try again."));
    } finally {
      abort.current = null;
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !progress) void upload(file);
  };

  const pct = Math.round((progress?.value ?? 0) * 100);

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          Interactive {value && <Badge tone={value.enabled ? "ok" : "outline"}>{value.enabled ? "On" : "Off"}</Badge>}
        </span>
      }
      description="A custom animation made for this article only. It runs on this page and nowhere else; the text stays as written above."
    >
      {progress ? (
        <div>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium text-ink">{progress.name}</p>
              <p className="text-[12px] text-muted" aria-live="polite">
                {pct < 100 ? `Uploading… ${pct}%` : "Checking the files…"}
              </p>
            </div>
            <Button variant="ghost" size="sm" icon={<XIcon className="h-4 w-4" />} onClick={() => abort.current?.abort()}>
              Cancel
            </Button>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : value ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand text-white">
              <SparklesIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium text-ink" title={value.name}>
                {value.name}
              </p>
              <p className="text-[12px] text-muted">
                {formatBytes(value.size)} · {value.files} {value.files === 1 ? "file" : "files"} · uploaded {formatDateTime(value.uploadedAt)}
              </p>
            </div>
            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" icon={<EyeIcon className="h-3.5 w-3.5" />} onClick={() => setPreviewing(true)}>
                  Preview
                </Button>
                <Button size="sm" icon={<RefreshCwIcon className="h-3.5 w-3.5" />} onClick={() => input.current?.click()}>
                  Replace
                </Button>
                <Button size="sm" variant="ghost" icon={<Trash2Icon className="h-3.5 w-3.5" />} onClick={() => onChange(null)}>
                  Remove
                </Button>
              </div>
            )}
          </div>
          <Switch
            checked={value.enabled}
            disabled={!canEdit}
            onChange={(enabled) => onChange({ ...value, enabled })}
            label="Show it on the site"
            description={!canEdit ? "Only administrators can change this." : live ? "Readers see the change after you press Update." : "Readers see it once the article is published."}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
            dragging ? "border-brand bg-brand-soft" : error ? "border-danger/60" : "border-line hover:border-brand/50 hover:bg-paper",
          )}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
            <UploadCloudIcon className="h-5 w-5" />
          </span>
          <span className="text-[13.5px] font-medium text-ink">
            Drop the animation .zip here, or <span className="text-brand underline underline-offset-2">browse</span>
          </span>
          <span className="text-[12px] text-muted">A .zip (script, styles, images, data) or a single .js file · up to {MAX_INTERACTIVE_SIZE_MB} MB</span>
        </button>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[12.5px] text-danger">
          {error}
        </p>
      )}
      {canEdit && (
        <>
          <p className="mt-3 text-[12px] text-muted">The file runs as code on your site. Upload only files from someone you trust.</p>
          <input
            ref={input}
            type="file"
            accept={ACCEPT.join(",")}
            aria-label="Animation file"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
        </>
      )}
      {previewing && <InteractivePreview getUrl={getPreviewUrl} onClose={() => setPreviewing(false)} />}
    </Panel>
  );
}

const DEVICES = {
  desktop: { label: "Computer", icon: <MonitorIcon className="h-4 w-4" />, width: 1440, height: 810 },
  phone: { label: "Phone", icon: <SmartphoneIcon className="h-4 w-4" />, width: 390, height: 780 },
} as const;

/** The real article page in a frame, at a computer's or a phone's width. */
function InteractivePreview({ getUrl, onClose }: { getUrl: () => Promise<string>; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const load = useRef(getUrl);

  useEffect(() => {
    let cancelled = false;
    load.current().then(
      (next) => !cancelled && setUrl(next),
      (err) => !cancelled && setError(getErrorMessage(err, "The preview could not be built")),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setRoom(entry!.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const { width, height } = DEVICES[device];
  const scale = room ? Math.min(1, room / width) : 0;

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title="Animation preview"
      description="The article as readers would see it, with your unsaved changes. Nothing is published."
      footer={
        <>
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="mr-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline">
              <ExternalLinkIcon className="h-4 w-4" /> Open full size in a new tab
            </a>
          )}
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className="mb-3 flex gap-2" role="group" aria-label="Screen size">
        {Object.entries(DEVICES).map(([key, d]) => (
          <Button key={key} size="sm" variant={device === key ? "primary" : "subtle"} icon={d.icon} aria-pressed={device === key} onClick={() => setDevice(key as keyof typeof DEVICES)}>
            {d.label}
          </Button>
        ))}
      </div>
      <div ref={box}>
        {error ? (
          <p role="alert" className="py-16 text-center text-[13.5px] text-danger">
            {error}
          </p>
        ) : url && scale ? (
          <div className="mx-auto overflow-hidden rounded-md border border-line bg-white" style={{ width: width * scale, height: height * scale }}>
            {/* Remounted per device: animations measure the page when they start. */}
            <iframe key={device} title="Animation preview" src={url} style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0" }} className="border-0" />
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted">
            <Spinner className="h-4 w-4" /> Building the preview…
          </div>
        )}
      </div>
    </Modal>
  );
}
