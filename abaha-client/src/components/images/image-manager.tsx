"use client";

import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { useImages } from "@/hooks/use-images";
import { IMAGE_CATEGORIES, type ImageCategory } from "@/types/image";
import { ImageGallery } from "./image-gallery";
import { ImageUploader } from "./image-uploader";

export function ImageManager() {
  const { images, meta, setPage, category, filterByCategory, status, error, reload, upload, remove } = useImages();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Images</h1>
        <p className="mt-1 text-sm text-subtle">
          Uploads are stored in the project&apos;s central <code className="font-mono">cdn-all-images/</code> folder.
        </p>
      </div>

      <Card title="Upload images" description="Select one or more images and a category.">
        <ImageUploader onUpload={upload} />
      </Card>

      <Card
        title="Library"
        actions={
          <select
            aria-label="Filter by category"
            value={category ?? ""}
            onChange={(event) => filterByCategory((event.target.value || undefined) as ImageCategory | undefined)}
            className="h-9 rounded-lg border border-line bg-surface px-2 text-sm"
          >
            <option value="">All categories</option>
            {IMAGE_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {value.charAt(0) + value.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        }
      >
        <div className="flex flex-col gap-5">
          <ImageGallery
            images={images}
            loading={status === "loading"}
            error={error}
            onRetry={reload}
            onDelete={remove}
          />
          {meta && <Pagination meta={meta} onPageChange={setPage} />}
        </div>
      </Card>
    </div>
  );
}
