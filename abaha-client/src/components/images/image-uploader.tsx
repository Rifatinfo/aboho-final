"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_UPLOAD } from "@/constants/api-endpoints";
import { getErrorMessage } from "@/lib/api-client";
import { IMAGE_CATEGORIES, type ImageCategory, type UploadedImage } from "@/types/image";
import { formatBytes } from "@/utils/format";

interface ImageUploaderProps {
  onUpload: (files: File[], category: ImageCategory) => Promise<{ images: UploadedImage[]; message: string }>;
}

/** Client-side checks give fast feedback; the API re-validates everything. */
function validateFiles(files: File[]): string | null {
  if (files.length === 0) return "Choose at least one image.";
  if (files.length > MAX_IMAGES_PER_UPLOAD) return `You can upload up to ${MAX_IMAGES_PER_UPLOAD} images at once.`;
  const invalidType = files.find((file) => !ACCEPTED_IMAGE_TYPES.includes(file.type));
  if (invalidType) return `"${invalidType.name}" is not a supported image type.`;
  const tooLarge = files.find((file) => file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024);
  if (tooLarge) return `"${tooLarge.name}" is larger than ${MAX_IMAGE_SIZE_MB} MB.`;
  return null;
}

export function ImageUploader({ onUpload }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [category, setCategory] = useState<ImageCategory>("GENERAL");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; message: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateFiles(files);
    if (validationError) {
      setFeedback({ type: "error", message: validationError });
      return;
    }

    setPending(true);
    setFeedback(null);
    try {
      const { message } = await onUpload(files, category);
      setFeedback({ type: "success", message });
      setFiles([]);
      if (inputRef.current) inputRef.current.value = "";
    } catch (error) {
      setFeedback({ type: "error", message: getErrorMessage(error, "Upload failed") });
    } finally {
      setPending(false);
    }
  }

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line px-4 py-8 text-center transition-colors hover:border-brand hover:bg-brand/5">
          <span className="text-sm font-medium">
            {files.length > 0 ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : "Click to choose images"}
          </span>
          <span className="text-xs text-subtle">
            {files.length > 0
              ? formatBytes(totalSize)
              : `JPEG, PNG, WebP, GIF or AVIF · up to ${MAX_IMAGE_SIZE_MB} MB each · max ${MAX_IMAGES_PER_UPLOAD}`}
          </span>
          <input
            ref={inputRef}
            type="file"
            name="images"
            multiple
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            className="sr-only"
            onChange={(event) => {
              setFiles(Array.from(event.target.files ?? []));
              setFeedback(null);
            }}
          />
        </label>

        <div className="flex flex-col gap-3 sm:w-48">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as ImageCategory)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-sm"
            >
              {IMAGE_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {value.charAt(0) + value.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" loading={pending} disabled={files.length === 0}>
            Upload
          </Button>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.message}</Alert>}
    </form>
  );
}
