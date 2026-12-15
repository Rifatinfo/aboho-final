"use client";

import Image from "next/image";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/api-client";
import type { UploadedImage } from "@/types/image";
import { formatBytes, formatDate } from "@/utils/format";

interface ImageGalleryProps {
  images: UploadedImage[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onDelete: (id: string) => Promise<void>;
}

export function ImageGallery({ images, loading, error, onRetry, onDelete }: ImageGalleryProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete(image: UploadedImage) {
    if (!window.confirm(`Delete "${image.originalName}"? The file is removed from storage.`)) return;
    setDeletingId(image.id);
    setDeleteError(null);
    try {
      await onDelete(image.id);
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Could not delete image"));
    } finally {
      setDeletingId(null);
    }
  }

  if (error) {
    return (
      <Alert variant="error" className="flex items-center justify-between gap-4">
        <span>{error}</span>
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      </Alert>
    );
  }

  if (loading && images.length === 0) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading images…" />
      </div>
    );
  }

  if (images.length === 0) {
    return <p className="py-16 text-center text-sm text-subtle">No images yet. Upload your first one above.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {deleteError && <Alert variant="error">{deleteError}</Alert>}
      <ul className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 ${loading ? "opacity-60" : ""}`}>
        {images.map((image) => (
          <li key={image.id} className="group overflow-hidden rounded-xl border border-line bg-surface">
            <div className="relative aspect-square bg-muted">
              <Image
                src={image.url}
                alt={image.originalName}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover"
              />
              <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-white">
                {image.category}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" title={image.originalName}>
                  {image.originalName}
                </p>
                <p className="text-xs text-subtle">
                  {formatBytes(image.size)} · {formatDate(image.createdAt)}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                loading={deletingId === image.id}
                onClick={() => handleDelete(image)}
                aria-label={`Delete ${image.originalName}`}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
