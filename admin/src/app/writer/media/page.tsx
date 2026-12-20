"use client";

import { CopyIcon, ImageIcon } from "lucide-react";
import { useState } from "react";
import { MediaUploader } from "@/components/media/media-uploader";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, SearchInput } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import type { MediaItem } from "@/types/cms";
import { formatBytes, timeAgo } from "@/utils/format";

/** The writer's own uploads: add images here or straight from the editor. */
export default function WriterMediaPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const list = useApi<MediaItem[]>("/writer/media", { page, limit: 24, search: q || undefined });

  return (
    <div className="space-y-6">
      <PageHeader title="Media" description="Images you’ve uploaded. Use them as featured images or inside your text; editors see them in the newsroom library." />
      <Panel title="Upload images">
        <MediaUploader compact onUploaded={() => void list.reload()} />
      </Panel>
      <Panel title="Your uploads" actions={<SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search your images…" className="w-64" />} bodyClassName="p-0">
        {list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data ? (
          <div className="p-4">
            <LoadingBlock rows={4} />
          </div>
        ) : list.data.length === 0 ? (
          <EmptyState icon={<ImageIcon />} title={q ? `No images match “${q}”` : "No uploads yet"} description="Images you add to your pieces show up here." />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {list.data.map((item) => (
                <li key={item.id} className="group">
                  <div className="relative overflow-hidden rounded-md border border-line bg-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={item.alt ?? ""} className="aspect-square w-full object-cover" />
                    <Button
                      size="icon"
                      aria-label="Copy image link"
                      className="absolute right-1.5 top-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                      onClick={async () => {
                        await navigator.clipboard.writeText(item.url);
                        toast.success("Image link copied");
                      }}
                    >
                      <CopyIcon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="mt-1 truncate text-[12px] text-ink-2" title={item.originalName}>
                    {item.originalName}
                  </p>
                  <p className="tnum text-[11.5px] text-muted">
                    {item.width}×{item.height} · {formatBytes(item.size)} · {timeAgo(item.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
            <Pagination meta={list.meta} onPage={setPage} />
          </>
        )}
      </Panel>
    </div>
  );
}
