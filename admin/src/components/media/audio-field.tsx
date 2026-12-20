"use client";

import { AudioLinesIcon, RefreshCwIcon, Trash2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ACCEPTED_AUDIO_EXTENSIONS, MAX_AUDIO_SIZE_MB } from "@/constants/api-endpoints";
import { getErrorMessage, uploadWithProgress } from "@/lib/api-client";
import { mediaPath } from "@/lib/media-endpoint";
import type { AudioValue } from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatBytes } from "@/utils/format";

const FORMAT_LABEL: Record<string, string> = {
  "audio/mpeg": "MP3",
  "audio/mp4": "M4A",
  "audio/aac": "AAC",
  "audio/ogg": "OGG",
  "audio/wav": "WAV",
  "audio/webm": "WebM",
  "audio/flac": "FLAC",
};

export function formatDuration(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return "";
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** Reads a local file's duration in the browser (undefined if the browser can't tell). */
function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (value?: number) => {
      URL.revokeObjectURL(url);
      audio.removeAttribute("src");
      resolve(value !== undefined && Number.isFinite(value) && value > 0 ? Math.round(value * 10) / 10 : undefined);
    };
    const timer = window.setTimeout(() => done(), 8000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      done();
    };
    audio.src = url;
  });
}

function check(file: File): string | undefined {
  const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")).toLowerCase() : "";
  if (!ACCEPTED_AUDIO_EXTENSIONS.includes(ext) && !file.type.startsWith("audio/")) {
    return "Choose an audio file: MP3, M4A, AAC, OGG, WAV, WebM or FLAC.";
  }
  if (file.size > MAX_AUDIO_SIZE_MB * 1024 * 1024) return `This file is ${formatBytes(file.size)}. Audio must be ${MAX_AUDIO_SIZE_MB} MB or smaller.`;
  return undefined;
}

/**
 * Upload, preview, relabel, replace or remove one audio file. The value is
 * what the content item stores in its data (the API adds the URL on read).
 */
export function AudioField({
  id,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id?: string;
  value: AudioValue | null;
  onChange: (value: AudioValue | null) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [dragging, setDragging] = useState(false);
  const [upload, setUpload] = useState<{ name: string; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const start = async (file: File) => {
    setError(null);
    const problem = check(file);
    if (problem) {
      setError(problem);
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setUpload({ name: file.name, progress: 0 });
    try {
      const form = new FormData();
      form.append("audio", file);
      const [res, duration] = await Promise.all([
        uploadWithProgress<AudioValue & { url: string }>(mediaPath("/audio"), form, {
          signal: controller.signal,
          onProgress: (p) => setUpload((u) => (u ? { ...u, progress: p } : u)),
        }),
        readDuration(file),
      ]);
      onChange({ ...res.data, ...(duration !== undefined && { duration }), ...(value?.title && { title: value.title }) });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setError(getErrorMessage(err, "The upload failed. Try again."));
    } finally {
      abort.current = null;
      setUpload(null);
      if (input.current) input.current.value = "";
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !upload) void start(file);
  };

  const picker = (
    <input
      ref={input}
      id={id}
      type="file"
      accept={["audio/*", ...ACCEPTED_AUDIO_EXTENSIONS].join(",")}
      className="sr-only"
      tabIndex={-1}
      aria-describedby={describedBy}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) void start(file);
      }}
    />
  );

  if (upload) {
    const pct = Math.round(upload.progress * 100);
    return (
      <div className="rounded-lg border border-line bg-white p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
            <UploadCloudIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium text-ink">{upload.name}</p>
            <p className="text-[12px] text-muted" aria-live="polite">
              {pct < 100 ? `Uploading… ${pct}%` : "Processing…"}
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
    );
  }

  if (value) {
    const meta = [formatDuration(value.duration), formatBytes(value.size), FORMAT_LABEL[value.mimeType] ?? value.mimeType].filter(Boolean).join(" · ");
    return (
      <div className={cn("rounded-lg border bg-white p-4", invalid ? "border-danger" : "border-line")}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand text-white">
            <AudioLinesIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium text-ink" title={value.originalName}>
              {value.originalName || "Audio file"}
            </p>
            <p className="text-[12px] text-muted">{meta}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" icon={<RefreshCwIcon className="h-3.5 w-3.5" />} onClick={() => input.current?.click()}>
              Replace
            </Button>
            <Button size="sm" variant="ghost" icon={<Trash2Icon className="h-3.5 w-3.5" />} onClick={() => onChange(null)} aria-label="Remove audio">
              Remove
            </Button>
          </div>
        </div>
        {value.url && (
          // A preview of exactly what readers will hear.
          <audio controls preload="metadata" src={value.url} className="mt-3 w-full" aria-label="Preview audio">
            <track kind="captions" />
          </audio>
        )}
        <div className="mt-3">
          <label htmlFor={`${id ?? "audio"}-title`} className="mb-1 block text-[12.5px] font-medium text-ink-2">
            Player label <span className="font-normal text-muted">(optional)</span>
          </label>
          <Input
            id={`${id ?? "audio"}-title`}
            bn
            value={value.title ?? ""}
            maxLength={120}
            placeholder="প্রতিবেদনটি শুনুন"
            onChange={(e) => onChange({ ...value, title: e.target.value || undefined })}
          />
        </div>
        {error && <p className="mt-2 text-[12.5px] text-danger">{error}</p>}
        {picker}
      </div>
    );
  }

  return (
    <div>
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
          dragging ? "border-brand bg-brand-soft" : invalid || error ? "border-danger/60 bg-white" : "border-line bg-white hover:border-brand/50 hover:bg-paper",
        )}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
          <AudioLinesIcon className="h-5 w-5" />
        </span>
        <span className="text-[13.5px] font-medium text-ink">
          Drop an audio file here, or <span className="text-brand underline underline-offset-2">browse</span>
        </span>
        <span className="text-[12px] text-muted">MP3, M4A, AAC, OGG, WAV, WebM or FLAC · up to {MAX_AUDIO_SIZE_MB} MB</span>
      </button>
      {error && <p className="mt-2 text-[12.5px] text-danger">{error}</p>}
      {picker}
    </div>
  );
}
