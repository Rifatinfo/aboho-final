"use client";

import Link from "next/link";
import { useState } from "react";
import { MediaUploader } from "@/components/media/media-uploader";
import { PageHeader, Panel } from "@/components/ui/kit";
import type { MediaItem } from "@/types/cms";
import { formatBytes } from "@/utils/format";

export default function UploadMediaPage() {
  const [uploaded, setUploaded] = useState<MediaItem[]>([]);
  return (
    <div className="space-y-6">
      <PageHeader title="Upload media" description="Files are checked by their contents, stored under a random name, and their dimensions recorded." />
      <Panel>
        <MediaUploader onUploaded={(items) => setUploaded((list) => [...items, ...list])} />
      </Panel>
      {uploaded.length > 0 && (
        <Panel title="Uploaded in this session" actions={<Link href="/admin/media" className="text-[12.5px] font-medium text-brand hover:underline">Open the library</Link>}>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {uploaded.map((item) => (
              <li key={item.id}>
                <Link href={`/admin/media?selected=${item.id}`} className="block overflow-hidden rounded-md border border-line hover:border-brand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt={item.alt ?? ""} className="aspect-square w-full object-cover" />
                </Link>
                <p className="mt-1 truncate text-[12px]">{item.originalName}</p>
                <p className="tnum text-[11.5px] text-muted">
                  {item.width}×{item.height} · {formatBytes(item.size)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
