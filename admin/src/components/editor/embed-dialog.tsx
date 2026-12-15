"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { embedInfo, PROVIDER_LABEL } from "./embeds";
import { EmbedPreview } from "./extensions/embed";

export type EmbedDialogState = { kind: "video" | "embed"; pos?: number; url?: string; caption?: string };

/**
 * Insert or change a video / social post / external embed, with a live
 * preview. Mounted only while open, so each opening starts fresh.
 */
export function EmbedDialog({ state, onClose, onSubmit }: { state: EmbedDialogState; onClose: () => void; onSubmit: (value: { url: string; caption: string }) => void }) {
  const [url, setUrl] = useState(state.url ?? "");
  const [caption, setCaption] = useState(state.caption ?? "");

  const info = url.trim() ? embedInfo(url) : null;
  const invalid = Boolean(url.trim()) && !info;
  const video = state.kind === "video";
  const notAVideo = video && info && (info.provider === "link" || info.provider === "x" || info.provider === "instagram" || (info.provider === "facebook" && info.ratio === null));

  return (
    <Modal
      open
      onClose={onClose}
      title={state.pos !== undefined ? "Change embed" : video ? "Insert video" : "Embed content"}
      description={
        video
          ? "Paste a YouTube, Vimeo, Facebook or TikTok video link, or a direct .mp4 / .webm address."
          : "Paste a link to a post or video from YouTube, Facebook, X, Instagram, TikTok or Vimeo. Other links are shown as a link card."
      }
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!info} onClick={() => info && onSubmit({ url: url.trim(), caption: caption.trim() })}>
            {state.pos !== undefined ? "Update" : "Insert"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="Link"
          error={invalid ? "Use a secure web address that starts with https://" : null}
          help={info ? `Detected: ${PROVIDER_LABEL[info.provider]}${notAVideo ? " — this isn't a video, it will be embedded as a post or link." : ""}` : undefined}
        >
          {(id, d) => <Input id={id} aria-describedby={d} aria-invalid={invalid} autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />}
        </Field>
        {info && (
          <div className="max-h-90 overflow-auto rounded-lg border border-line bg-paper p-3">
            <EmbedPreview url={url.trim()} />
          </div>
        )}
        <Field label="Caption">{(id) => <Input id={id} bn value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Optional" />}</Field>
      </div>
    </Modal>
  );
}
