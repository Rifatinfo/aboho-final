"use client";

import { ImagePlusIcon, LibraryIcon, LinkIcon, UploadCloudIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MediaPicker } from "@/components/media/media-picker";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Tabs } from "@/components/ui/kit";
import { Modal } from "@/components/ui/modal";
import { getErrorMessage } from "@/lib/api-client";
import { cn } from "@/utils/cn";
import { httpsUrl } from "./doc";
import type { FigureImageAttrs } from "./extensions/figure-image";
import { ACCEPTED_IMAGE_TYPES, imageFiles, MAX_IMAGE_MB, uploadImages } from "./upload";

export type ImageChoice = Pick<FigureImageAttrs, "mediaId" | "src" | "alt" | "caption" | "credit">;

/**
 * Insert (or replace) images: upload from the computer with a preview, pick
 * from the media library, or use a web address.
 */
export function ImageDialog({ replacing, onClose, onChoose }: { replacing: boolean; onClose: () => void; onChoose: (images: ImageChoice[]) => void }) {
  const [tab, setTab] = useState("upload");
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([]);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [credit, setCredit] = useState("");
  const [url, setUrl] = useState("");
  const [urlOk, setUrlOk] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [picker, setPicker] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Free the preview URLs when the dialog closes (it is mounted only while open).
  const previews = useRef<string[]>([]);
  useEffect(() => {
    previews.current = files.map((f) => f.preview);
  }, [files]);
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const addFiles = (list: FileList | File[] | null) => {
    const valid = imageFiles(list);
    if (list && valid.length < Array.from(list).length) setError("Only JPEG, PNG, WebP, GIF and AVIF images can be added.");
    else setError(null);
    const next = valid.slice(0, replacing ? 1 : 10).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setFiles((current) => {
      current.forEach((f) => URL.revokeObjectURL(f.preview));
      return next;
    });
  };

  const details = { alt: alt.trim(), caption: caption.trim(), credit: credit.trim() };

  const upload = async () => {
    if (!files.length) return;
    setBusy(true);
    setError(null);
    try {
      const items = await uploadImages(files.map((f) => f.file), details.alt);
      onChoose(items.map((item) => ({ mediaId: item.id, src: item.url, ...details, alt: details.alt || item.alt || "" })));
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  };

  const fromUrl = () => {
    const src = httpsUrl(url);
    if (!src) {
      setError("Use a secure web address that starts with https://");
      return;
    }
    onChoose([{ mediaId: null, src, ...details }]);
    onClose();
  };

  const detailFields = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Alt text" help="Describes the image for screen readers and search engines." className="sm:col-span-2">
        {(id, d) => <Input id={id} aria-describedby={d} bn value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="What does the image show?" />}
      </Field>
      <Field label="Caption">{(id) => <Input id={id} bn value={caption} onChange={(e) => setCaption(e.target.value)} />}</Field>
      <Field label="Credit / source">{(id) => <Input id={id} bn value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="e.g. আবহ" />}</Field>
    </div>
  );

  return (
    <>
      <Modal
        open={!picker}
        onClose={onClose}
        title={replacing ? "Replace image" : "Insert image"}
        description="Upload from your computer, choose from the media library, or use a web address."
        size="lg"
        footer={
          tab === "library" ? null : (
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              {tab === "upload" ? (
                <Button variant="primary" loading={busy} disabled={!files.length} icon={<UploadCloudIcon className="h-4 w-4" />} onClick={upload}>
                  {files.length > 1 ? `Upload & insert ${files.length} images` : replacing ? "Upload & replace" : "Upload & insert"}
                </Button>
              ) : (
                <Button variant="primary" disabled={!url.trim() || urlOk === false} onClick={fromUrl}>
                  {replacing ? "Replace" : "Insert"}
                </Button>
              )}
            </>
          )
        }
      >
        <Tabs
          items={[
            { key: "upload", label: "Upload" },
            { key: "library", label: "Media library" },
            { key: "url", label: "From URL" },
          ]}
          active={tab}
          onChange={(key) => {
            setTab(key);
            setError(null);
          }}
          className="mb-4"
        />

        {tab === "upload" && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              className={cn("rounded-lg border-2 border-dashed p-5 text-center transition-colors", dragging ? "border-brand bg-brand-soft" : "border-line bg-paper")}
            >
              {files.length ? (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {files.map((f, i) => (
                    <li key={f.preview} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file before upload */}
                      <img src={f.preview} alt="" className="aspect-4/3 w-full rounded-md object-cover" />
                      <button
                        type="button"
                        aria-label={`Remove ${f.file.name}`}
                        onClick={() => setFiles((current) => current.filter((_, j) => j !== i))}
                        className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-white hover:bg-ink"
                      >
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                      <p className="mt-1 truncate text-[11.5px] text-muted">{f.file.name}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <ImagePlusIcon className="mx-auto h-8 w-8 text-faint" />
              )}
              <p className="mt-3 text-[13px] text-ink-2">
                Drag images here or{" "}
                <button type="button" onClick={() => input.current?.click()} className="font-medium text-brand underline underline-offset-2">
                  choose {files.length ? "other files" : "files"}
                </button>
              </p>
              <p className="mt-1 text-[12px] text-muted">JPEG, PNG, WebP, GIF or AVIF, up to {MAX_IMAGE_MB} MB each.</p>
              <input ref={input} type="file" accept={ACCEPTED_IMAGE_TYPES.join(",")} multiple={!replacing} hidden onChange={(e) => addFiles(e.target.files)} />
            </div>
            {detailFields}
          </div>
        )}

        {tab === "library" && (
          <div className="rounded-lg border border-line bg-paper p-6 text-center">
            <LibraryIcon className="mx-auto h-8 w-8 text-faint" />
            <p className="mt-2 text-[13px] text-ink-2">Pick images that are already in the media library.</p>
            <Button className="mt-3" variant="primary" onClick={() => setPicker(true)}>
              Browse media library
            </Button>
          </div>
        )}

        {tab === "url" && (
          <div className="space-y-4">
            <Field label="Image address" help="A secure (https) link to an image on another website." error={urlOk === false ? "That address doesn't load as an image." : null}>
              {(id, d) => (
                <div className="flex gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-muted">
                    <LinkIcon className="h-4 w-4" />
                  </span>
                  <Input
                    id={id}
                    aria-describedby={d}
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setUrlOk(null);
                      setError(null);
                    }}
                    placeholder="https://"
                  />
                </div>
              )}
            </Field>
            {httpsUrl(url) && (
              // eslint-disable-next-line @next/next/no-img-element -- preview of an external image address
              <img src={httpsUrl(url)!} alt="" onLoad={() => setUrlOk(true)} onError={() => setUrlOk(false)} className={cn("max-h-64 rounded-md border border-line object-contain", urlOk === false && "hidden")} />
            )}
            {detailFields}
          </div>
        )}

        {error && <p className="mt-3 text-[12.5px] text-danger">{error}</p>}
      </Modal>

      <MediaPicker
        open={picker}
        multiple={!replacing}
        title={replacing ? "Choose the new image" : "Choose images"}
        onClose={() => setPicker(false)}
        onSelect={(items) => {
          setPicker(false);
          if (!items.length) return;
          onChoose(items.map((item) => ({ mediaId: item.id, src: item.url, alt: details.alt || item.alt || "", caption: details.caption || item.caption || "", credit: details.credit })));
          onClose();
        }}
      />
    </>
  );
}
