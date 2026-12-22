"use client";

import { CheckIcon, CopyIcon, ImageIcon, LayoutGridIcon, ListIcon, RefreshCwIcon, Trash2Icon, UploadIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Bn, EmptyState, ErrorState, PageHeader, Pagination, Panel, SearchInput, Table, Td, Th } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { MediaItem, MediaUsage } from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatBytes, formatDateTime, timeAgo } from "@/utils/format";

const USAGE_HREF: Record<string, (id: string) => string> = {
  content: (id) => `/admin/content/edit/${id}`,
  gallery: (id) => `/admin/content/edit/${id}`,
  author: (id) => `/admin/authors?edit=${id}`,
  category: (id) => `/admin/categories/${id}`,
  page: (id) => `/admin/pages/${id}`,
  setting: () => "/admin/settings",
  user: () => "/admin/users",
};

function MediaDetail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const { can, user } = useAuth();
  const { data, error, reload } = useApi<MediaItem & { usage: MediaUsage[] }>(`/cms/media/${id}`);
  // Everyone can delete what they uploaded; media.delete also covers everyone else's uploads.
  const mayDelete = can("media.delete") || (Boolean(user) && data?.uploadedBy?.id === user?.id);
  const [form, setForm] = useState({ title: "", alt: "", caption: "", folder: "" });
  const [saving, setSaving] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (data) setForm({ title: data.title ?? "", alt: data.alt ?? "", caption: data.caption ?? "", folder: data.folder ?? "" });
  }, [data]);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/cms/media/${id}`, form);
      toast.success("Media details saved");
      await reload();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const replace = async (file: File) => {
    setReplacing(true);
    try {
      const body = new FormData();
      body.append("image", file);
      await api.put(`/cms/media/${id}/file`, body);
      toast.success("Image replaced", "Every place that uses it now shows the new file.");
      await reload();
      onChanged();
    } catch (err) {
      toast.error("Could not replace the image", getErrorMessage(err));
    } finally {
      setReplacing(false);
    }
  };

  const remove = async () => {
    const used = data?.usage.length ?? 0;
    const ok = await confirm({
      title: used ? "Delete an image that is in use?" : "Delete this image?",
      message: used ? `It is used in ${used} place${used === 1 ? "" : "s"}. Those places will lose the image.` : "The file is removed from the server.",
      confirmLabel: used ? "Delete anyway" : "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/cms/media/${id}`, { query: { force: used > 0 || undefined } });
      toast.success("Image deleted");
      onChanged();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Modal open onClose={onClose} side title={data?.title || data?.originalName || "Media"} description={data ? `${data.mimeType} · ${formatBytes(data.size)}` : undefined}
      footer={
        data && (
          <>
            {mayDelete && (
              <Button variant="ghost" className="mr-auto text-danger" icon={<Trash2Icon className="h-4 w-4" />} onClick={remove}>
                Delete
              </Button>
            )}
            {can("media.edit") && (
              <Button variant="primary" loading={saving} onClick={save}>
                Save details
              </Button>
            )}
          </>
        )
      }
    >
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={data.url} alt={data.alt ?? ""} className="max-h-72 w-full rounded-md border border-line bg-paper object-contain" />
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
            <dt className="text-muted">Dimensions</dt>
            <dd className="tnum">{data.width && data.height ? `${data.width} × ${data.height} px` : "Unknown"}</dd>
            <dt className="text-muted">File size</dt>
            <dd className="tnum">{formatBytes(data.size)}</dd>
            <dt className="text-muted">Uploaded</dt>
            <dd>
              {formatDateTime(data.createdAt)}
              {data.uploadedBy && ` by ${data.uploadedBy.name}`}
            </dd>
            <dt className="text-muted">File name</dt>
            <dd className="truncate" title={data.originalName}>
              {data.originalName}
            </dd>
          </dl>
          <div className="flex gap-2">
            <Input readOnly value={data.url} aria-label="Image URL" className="font-mono text-[12px]" onFocus={(e) => e.target.select()} />
            <Button
              icon={copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
              onClick={async () => {
                await navigator.clipboard.writeText(data.url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Copied" : "Copy URL"}
            </Button>
          </div>
          {can("media.edit") && (
            <>
              <div className="grid gap-3">
                <Field label="Title">{(fid) => <Input id={fid} bn value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />}</Field>
                <Field label="Alt text" help="Describe the image for people who can't see it.">
                  {(fid) => <Input id={fid} bn value={form.alt} onChange={(e) => setForm((f) => ({ ...f, alt: e.target.value }))} />}
                </Field>
                <Field label="Caption">{(fid) => <Textarea id={fid} bn rows={2} value={form.caption} onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))} />}</Field>
                <Field label="Folder">{(fid) => <Input id={fid} value={form.folder} onChange={(e) => setForm((f) => ({ ...f, folder: e.target.value }))} placeholder="No folder" />}</Field>
              </div>
              <div className="rounded-md border border-line-soft p-3">
                <p className="text-[13px] font-medium">Replace the file</p>
                <p className="mt-0.5 text-[12.5px] text-muted">Keeps every place that uses this image; only the picture changes.</p>
                <Button size="sm" className="mt-2" loading={replacing} icon={<RefreshCwIcon className="h-3.5 w-3.5" />} onClick={() => fileInput.current?.click()}>
                  Choose new file
                </Button>
                <input ref={fileInput} type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && replace(e.target.files[0])} />
              </div>
            </>
          )}
          <div>
            <p className="mb-1.5 text-[13px] font-medium">Used in {data.usage.length} place{data.usage.length === 1 ? "" : "s"}</p>
            {data.usage.length === 0 ? (
              <p className="text-[12.5px] text-muted">Not used anywhere. It can be deleted safely.</p>
            ) : (
              <ul className="divide-y divide-line-soft rounded-md border border-line-soft">
                {data.usage.map((u, i) => (
                  <li key={`${u.kind}-${u.id}-${i}`}>
                    <Link href={USAGE_HREF[u.kind]?.(u.id) ?? "#"} className="flex items-center justify-between gap-2 px-3 py-2 text-[13px] hover:bg-paper">
                      <Bn className="truncate">{u.label}</Bn>
                      <span className="shrink-0 text-[12px] text-muted">{u.field}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Library() {
  const params = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("");
  const [type, setType] = useState("");
  const [unused, setUnused] = useState(false);
  const [sort, setSort] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(params.get("selected"));
  const [selected, setSelected] = useState<string[]>([]);
  const q = useDebounced(search);
  const [sortBy, sortOrder] = sort.split(":");
  const list = useApi<MediaItem[]>("/cms/media", { page, limit: 36, search: q || undefined, folder: folder || undefined, type: type || undefined, unused: unused || undefined, sortBy, sortOrder });
  const folders = useApi<{ folder: string; count: number }[]>("/cms/media/folders");
  const stats = useApi<{ total: number; totalSize: number; unused: number }>("/cms/media/stats");

  const refresh = async () => {
    await Promise.all([list.reload(), stats.reload(), folders.reload()]);
  };

  const bulkDelete = async () => {
    const ok = await confirm({
      title: `Delete ${selected.length} images?`,
      message: can("media.delete") ? "Images that are still in use are skipped." : "Images that are still in use, or that someone else uploaded, are skipped.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      const { data } = await api.post<{ deleted: string[]; skipped: { id: string }[] }>("/cms/media/bulk-delete", { ids: selected, force: false });
      toast.success(`${data.deleted.length} deleted`, data.skipped.length ? `${data.skipped.length} skipped (in use${can("media.delete") ? "" : " or uploaded by someone else"})` : undefined);
      setSelected([]);
      await refresh();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : getErrorMessage(error));
    }
  };

  const items = list.data ?? [];
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div>
      <PageHeader
        title="Media library"
        description={stats.data ? `${stats.data.total} files · ${formatBytes(stats.data.totalSize)} · ${stats.data.unused} unused` : "Every image used on the site."}
        actions={
          can("media.upload") && (
            <LinkButton href="/admin/media/upload" variant="primary" icon={<UploadIcon className="h-4 w-4" />}>
              Upload
            </LinkButton>
          )
        }
      />
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search name, title, alt text or caption" className="lg:w-80" />
          <Select aria-label="Folder" value={folder} onChange={(e) => (setFolder(e.target.value), setPage(1))} className="lg:w-48">
            <option value="">All folders</option>
            {(folders.data ?? []).map((f) => (
              <option key={f.folder} value={f.folder}>
                {f.folder} ({f.count})
              </option>
            ))}
          </Select>
          <Select aria-label="File type" value={type} onChange={(e) => (setType(e.target.value), setPage(1))} className="lg:w-36">
            <option value="">All types</option>
            {["jpeg", "png", "webp", "gif", "avif"].map((t) => (
              <option key={t} value={t}>
                {t.toUpperCase()}
              </option>
            ))}
          </Select>
          <Checkbox checked={unused} onChange={(v) => (setUnused(v), setPage(1))} label="Unused only" />
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="lg:ml-auto lg:w-44">
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="size:desc">Largest first</option>
            <option value="originalName:asc">Name A–Z</option>
          </Select>
          <div className="flex rounded-md border border-line">
            <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")} className={cn("p-2", view === "grid" ? "bg-brand-soft text-brand" : "text-muted")}>
              <LayoutGridIcon className="h-4 w-4" />
            </button>
            <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")} className={cn("p-2", view === "list" ? "bg-brand-soft text-brand" : "text-muted")}>
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
        {selected.length > 0 && (
          <div className="flex items-center gap-3 border-b border-line-soft bg-brand-soft/50 px-4 py-2 text-[13px]">
            <span className="font-medium">{selected.length} selected</span>
            <Button size="sm" variant="danger" onClick={bulkDelete}>
              Delete selected
            </Button>
            <button type="button" className="ml-auto text-muted hover:text-ink" onClick={() => setSelected([])}>
              Clear selection
            </button>
          </div>
        )}
        {list.loading && !list.data ? (
          <LoadingBlock rows={6} />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ImageIcon />}
            title={unused ? "No unused images" : "No images found"}
            description={unused ? "Every image in the library is in use." : "Upload images or change the filters."}
            action={can("media.upload") && <LinkButton href="/admin/media/upload">Upload images</LinkButton>}
          />
        ) : view === "grid" ? (
          <ul className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {items.map((item) => (
              <li key={item.id} className="group relative">
                <button type="button" onClick={() => setOpenId(item.id)} className="block w-full overflow-hidden rounded-md border border-line bg-paper text-left hover:border-brand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt={item.alt ?? ""} loading="lazy" className="aspect-square w-full object-cover" />
                </button>
                <div className="absolute left-1.5 top-1.5">
                  <span className={cn("rounded bg-white/90 p-0.5", selected.includes(item.id) ? "block" : "hidden group-hover:block")}>
                    <Checkbox aria-label={`Select ${item.originalName}`} checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
                  </span>
                </div>
                {item.usageCount === 0 && (
                  <Badge tone="outline" className="absolute right-1.5 top-1.5 bg-white/90">
                    Unused
                  </Badge>
                )}
                <p className="mt-1.5 truncate text-[12.5px] font-medium" title={item.title ?? item.originalName}>
                  {item.title ?? item.originalName}
                </p>
                <p className="tnum text-[11.5px] text-muted">
                  {item.width && item.height ? `${item.width}×${item.height} · ` : ""}
                  {formatBytes(item.size)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-10" />
                <Th>File</Th>
                <Th>Folder</Th>
                <Th>Dimensions</Th>
                <Th className="text-right">Size</Th>
                <Th className="text-right">Used</Th>
                <Th>Uploaded</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-paper/60">
                  <Td>
                    <Checkbox aria-label={`Select ${item.originalName}`} checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
                  </Td>
                  <Td>
                    <button type="button" onClick={() => setOpenId(item.id)} className="flex items-center gap-3 text-left">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt="" className="h-10 w-10 rounded object-cover" loading="lazy" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium hover:text-brand">{item.title ?? item.originalName}</span>
                        <span className="block truncate text-[12px] text-muted">{item.alt ?? "No alt text"}</span>
                      </span>
                    </button>
                  </Td>
                  <Td className="text-muted">{item.folder ?? "—"}</Td>
                  <Td className="tnum text-muted">{item.width && item.height ? `${item.width} × ${item.height}` : "—"}</Td>
                  <Td className="tnum text-right text-muted">{formatBytes(item.size)}</Td>
                  <Td className="tnum text-right">{item.usageCount ? item.usageCount : <span className="text-faint">0</span>}</Td>
                  <Td className="text-muted">{timeAgo(item.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination meta={list.meta} onPage={setPage} />
      </Panel>
      {openId && <MediaDetail id={openId} onClose={() => setOpenId(null)} onChanged={() => void refresh()} />}
    </div>
  );
}

export default function MediaPage() {
  return (
    <Suspense>
      <Library />
    </Suspense>
  );
}
