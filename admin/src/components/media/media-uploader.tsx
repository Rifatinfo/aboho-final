"use client";

import { UploadCloudIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_UPLOAD } from "@/constants/api-endpoints";
import { api, getErrorMessage } from "@/lib/api-client";
import { mediaPath } from "@/lib/media-endpoint";
import type { MediaItem } from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatBytes } from "@/utils/format";

interface Pending {
  file: File;
  preview: string;
  error?: string;
}

function check(file: File): string | undefined {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Not a JPEG, PNG, WebP, GIF or AVIF image";
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return `Larger than ${MAX_IMAGE_SIZE_MB} MB`;
  return undefined;
}

/** Drag-and-drop uploader. Calls onUploaded with the stored media items. */
export function MediaUploader({ onUploaded, defaultFolder = "", compact }: { onUploaded: (items: MediaItem[]) => void; defaultFolder?: string; compact?: boolean }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [dragging, setDragging] = useState(false);
  const [folder, setFolder] = useState(defaultFolder);
  const [alt, setAlt] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [uploading, setUploading] = useState(false);

  useEffect(() => () => pending.forEach((p) => URL.revokeObjectURL(p.preview)), [pending]);

  const add = (files: FileList | File[]) => {
    const next = [...pending, ...Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file), error: check(file) }))];
    if (next.length > MAX_IMAGES_PER_UPLOAD) toast.info(`Up to ${MAX_IMAGES_PER_UPLOAD} images per upload`, "The rest were left out.");
    setPending(next.slice(0, MAX_IMAGES_PER_UPLOAD));
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) add(event.dataTransfer.files);
  };

  const valid = pending.filter((p) => !p.error);

  const upload = async () => {
    if (!valid.length) return;
    setUploading(true);
    try {
      const form = new FormData();
      valid.forEach((p) => form.append("images", p.file));
      form.append("category", category);
      if (folder.trim()) form.append("folder", folder.trim());
      if (alt.trim()) form.append("alt", alt.trim());
      const { data, message } = await api.post<MediaItem[]>(mediaPath(), form);
      toast.success(message);
      setPending([]);
      setAlt("");
      onUploaded(data);
    } catch (error) {
      toast.error("Upload failed", getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 text-center transition-colors",
          compact ? "py-8" : "py-14",
          dragging ? "border-brand bg-brand-soft" : "border-line bg-paper/60",
        )}
      >
        <UploadCloudIcon className="h-8 w-8 text-brand" />
        <p className="mt-3 text-sm font-medium text-ink">Drop images here</p>
        <p className="mt-1 text-[12.5px] text-muted">
          JPEG, PNG, WebP, GIF or AVIF · up to {MAX_IMAGE_SIZE_MB} MB each · {MAX_IMAGES_PER_UPLOAD} at a time
        </p>
        <Button size="sm" className="mt-4" onClick={() => input.current?.click()}>
          Choose files
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {pending.length > 0 && (
        <>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {pending.map((p, index) => (
              <li key={p.preview} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className={cn("aspect-square w-full rounded-md border object-cover", p.error ? "border-danger opacity-50" : "border-line")} />
                <button
                  type="button"
                  aria-label={`Remove ${p.file.name}`}
                  onClick={() => setPending((list) => list.filter((_, i) => i !== index))}
                  className="absolute right-1 top-1 rounded-full bg-ink/70 p-0.5 text-white hover:bg-ink"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
                <p className="mt-1 truncate text-[11.5px] text-muted" title={p.file.name}>
                  {p.error ? <span className="text-danger">{p.error}</span> : `${formatBytes(p.file.size)}`}
                </p>
              </li>
            ))}
          </ul>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Folder" help="Optional, e.g. home or news/2026">
              {(id) => <Input id={id} value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="No folder" />}
            </Field>
            <Field label="Alt text" help="Applied to every file in this upload">
              {(id) => <Input id={id} bn value={alt} onChange={(e) => setAlt(e.target.value)} />}
            </Field>
            <Field label="Storage group">
              {(id) => (
                <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="GENERAL">General</option>
                  <option value="BANNER">Banners</option>
                  <option value="PRODUCT">Products</option>
                </Select>
              )}
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setPending([])}>Clear</Button>
            <Button variant="primary" loading={uploading} disabled={!valid.length} onClick={upload}>
              Upload {valid.length} {valid.length === 1 ? "image" : "images"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
