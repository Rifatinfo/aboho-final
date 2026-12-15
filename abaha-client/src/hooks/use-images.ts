"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api-client";
import { imageService } from "@/services/image.service";
import type { PaginationMeta } from "@/types/api";
import type { ImageCategory, UploadedImage } from "@/types/image";

interface UseImagesOptions {
  limit?: number;
}

interface FetchResult {
  /** The request this result belongs to; a mismatch means a newer request is in flight. */
  key: string;
  images: UploadedImage[];
  meta: PaginationMeta | null;
  error: string | null;
}

/** Paginated image list with upload and delete, exposing loading/error states. */
export function useImages({ limit = 12 }: UseImagesOptions = {}) {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<ImageCategory | undefined>();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<FetchResult>({ key: "", images: [], meta: null, error: null });

  const requestKey = `${page}|${limit}|${category ?? ""}|${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    imageService
      .list({ page, limit, category }, controller.signal)
      .then(({ items, meta }) => setResult({ key: requestKey, images: items, meta, error: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult((previous) => ({ ...previous, key: requestKey, error: getErrorMessage(error, "Could not load images") }));
      });
    return () => controller.abort();
  }, [page, limit, category, requestKey]);

  const loading = result.key !== requestKey;
  const status = loading ? "loading" : result.error ? "error" : "success";

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const filterByCategory = useCallback((next: ImageCategory | undefined) => {
    setCategory(next);
    setPage(1);
  }, []);

  const upload = useCallback(
    async (files: File[], uploadCategory: ImageCategory) => {
      const uploaded = await imageService.upload(files, uploadCategory);
      if (page === 1) reload();
      else setPage(1);
      return uploaded;
    },
    [page, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      await imageService.remove(id);
      // Step back a page if the last item on this page was removed.
      if (result.images.length === 1 && page > 1) setPage(page - 1);
      else reload();
    },
    [result.images.length, page, reload],
  );

  return {
    images: result.images,
    meta: result.meta,
    error: loading ? null : result.error,
    status,
    page,
    setPage,
    category,
    filterByCategory,
    reload,
    upload,
    remove,
  } as const;
}
