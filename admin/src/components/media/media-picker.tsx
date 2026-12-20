"use client";

import { CheckIcon, ImageIcon, ImagePlusIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Pagination, SearchInput, Tabs } from "@/components/ui/kit";
import { Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi, useDebounced } from "@/hooks/use-api";
import { mediaPath } from "@/lib/media-endpoint";
import type { MediaItem, MediaRef } from "@/types/cms";
import { cn } from "@/utils/cn";
import { MediaUploader } from "./media-uploader";

interface PickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaRef[]) => void;
  multiple?: boolean;
  title?: string;
}

/** Browse or upload images and pick one (or several). */
export function MediaPicker({ open, onClose, onSelect, multiple, title }: PickerProps) {
  const [tab, setTab] = useState("library");
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<MediaRef[]>([]);
  const q = useDebounced(search);
  const list = useApi<MediaItem[]>(open ? mediaPath() : null, { page, limit: 24, search: q || undefined, folder: folder || undefined });
  const folders = useApi<{ folder: string; count: number }[]>(open ? mediaPath("/folders") : null);

  const toggle = (item: MediaRef) => {
    if (!multiple) {
      setSelected([item]);
      return;
    }
    setSelected((s) => (s.some((x) => x.id === item.id) ? s.filter((x) => x.id !== item.id) : [...s, item]));
  };

  const finish = (items = selected) => {
    if (!items.length) return;
    onSelect(items);
    setSelected([]);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={title ?? (multiple ? "Choose images" : "Choose an image")}
      description="Pick from the media library or upload new files."
      footer={
        tab === "library" && (
          <>
            <span className="mr-auto text-[13px] text-muted">{selected.length ? `${selected.length} selected` : "Nothing selected"}</span>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={!selected.length} onClick={() => finish()}>
              {multiple ? `Add ${selected.length || ""} images`.replace("  ", " ") : "Use this image"}
            </Button>
          </>
        )
      }
    >
      <Tabs
        items={[
          { key: "library", label: "Media library" },
          { key: "upload", label: "Upload" },
        ]}
        active={tab}
        onChange={setTab}
        className="mb-4"
      />
      {tab === "upload" ? (
        <MediaUploader
          compact
          onUploaded={(items) => {
            if (!multiple && items[0]) finish([items[0]]);
            else {
              setSelected((s) => [...s, ...items]);
              setTab("library");
              void list.reload();
            }
          }}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search by name, title or alt text"
              className="flex-1"
            />
            <Select
              aria-label="Folder"
              value={folder}
              onChange={(e) => {
                setFolder(e.target.value);
                setPage(1);
              }}
              className="sm:w-52"
            >
              <option value="">All folders</option>
              {(folders.data ?? []).map((f) => (
                <option key={f.folder} value={f.folder}>
                  {f.folder} ({f.count})
                </option>
              ))}
            </Select>
          </div>
          {list.loading && !list.data ? (
            <LoadingBlock rows={3} />
          ) : list.error ? (
            <ErrorState message={list.error} onRetry={list.reload} />
          ) : !list.data?.length ? (
            <EmptyState icon={<ImageIcon />} title="No images found" description="Upload images or change the filters." />
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {list.data.map((item) => {
                const isSelected = selected.some((s) => s.id === item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggle(item)}
                      onDoubleClick={() => !multiple && finish([item])}
                      aria-pressed={isSelected}
                      className={cn("group relative block w-full overflow-hidden rounded-md border-2 text-left", isSelected ? "border-brand" : "border-transparent hover:border-line")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt={item.alt ?? ""} loading="lazy" className="aspect-square w-full bg-line-soft object-cover" />
                      {isSelected && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                          <CheckIcon className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                    <p className="mt-1 truncate text-[11.5px] text-muted" title={item.originalName}>
                      {item.title ?? item.originalName}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="-mx-5 mt-3">
            <Pagination meta={list.meta} onPage={setPage} />
          </div>
        </>
      )}
    </Modal>
  );
}

/** An image slot: preview with change/remove, or an empty "choose" box. */
export function ImageField({
  value,
  onChange,
  label = "Choose image",
  aspect = "aspect-video",
  invalid,
}: {
  value: MediaRef | null;
  onChange: (value: MediaRef | null) => void;
  label?: string;
  aspect?: string;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {value ? (
        <div className="group relative overflow-hidden rounded-md border border-line bg-paper">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.url} alt={value.alt ?? ""} className={cn("w-full object-cover", aspect)} />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-ink/80 to-transparent p-2">
            <span className="tnum text-[11.5px] text-white/85">{value.width && value.height ? `${value.width}×${value.height}` : ""}</span>
            <span className="flex gap-1.5">
              <Button size="sm" onClick={() => setOpen(true)}>
                Change
              </Button>
              <Button size="icon" aria-label="Remove image" onClick={() => onChange(null)}>
                <XIcon className="h-4 w-4" />
              </Button>
            </span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed text-[13px] text-muted hover:border-brand hover:text-brand",
            aspect,
            invalid ? "border-danger" : "border-line",
          )}
        >
          <ImagePlusIcon className="h-6 w-6" />
          {label}
        </button>
      )}
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(items) => onChange(items[0] ?? null)} />
    </>
  );
}
