"use client";

import { useState } from "react";
import { ImageField } from "@/components/media/media-picker";
import { Field, Input, Switch, Textarea } from "@/components/ui/field";
import type { MediaRef, SeoValue } from "@/types/cms";
import { cn } from "@/utils/cn";

function Counter({ value, ideal }: { value: string; ideal: [number, number] }) {
  const n = value.length;
  const tone = n === 0 ? "text-faint" : n < ideal[0] || n > ideal[1] ? "text-warn" : "text-ok";
  return <span className={cn("tnum text-[12px]", tone)}>{n} / {ideal[1]}</span>;
}

/** SEO title, description, keywords, canonical URL, Open Graph image and indexing. */
export function SeoEditor({
  value,
  onChange,
  images,
  onImage,
  fallbackTitle,
  fallbackDescription,
  path,
  siteUrl,
}: {
  value: SeoValue;
  onChange: (v: SeoValue) => void;
  images: Record<string, MediaRef>;
  onImage: (img: MediaRef) => void;
  fallbackTitle: string;
  fallbackDescription?: string;
  path?: string | null;
  siteUrl: string;
}) {
  const [keywordText, setKeywordText] = useState((value.keywords ?? []).join(", "));
  const set = (patch: Partial<SeoValue>) => onChange({ ...value, ...patch });
  const title = value.title || fallbackTitle || "Untitled";
  const description = value.description || fallbackDescription || "";

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-line-soft bg-paper/60 p-3" aria-label="Search result preview">
        <p className="truncate text-[12.5px] text-ok">{`${siteUrl}${path ? decodeURIComponent(path) : ""}`}</p>
        <p className="font-bn truncate text-[17px] text-[#1a0dab]">{title} · আবহ</p>
        <p className="font-bn line-clamp-2 text-[13.5px] text-ink-2">{description || "No description: search engines will pick text from the page."}</p>
      </div>
      <Field label="SEO title" help="Shown in search results and browser tabs. Leave empty to use the title." aside={<Counter value={value.title ?? ""} ideal={[20, 65]} />}>
        {(id) => <Input id={id} bn value={value.title ?? ""} onChange={(e) => set({ title: e.target.value })} placeholder={fallbackTitle} maxLength={200} />}
      </Field>
      <Field label="Meta description" help="One or two sentences that make someone click." aside={<Counter value={value.description ?? ""} ideal={[50, 160]} />}>
        {(id) => <Textarea id={id} bn value={value.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder={fallbackDescription} maxLength={500} />}
      </Field>
      <Field label="Keywords" help="Separate with commas.">
        {(id) => (
          <Input
            id={id}
            bn
            value={keywordText}
            onChange={(e) => {
              setKeywordText(e.target.value);
              set({ keywords: e.target.value.split(",").map((k) => k.trim()).filter(Boolean).slice(0, 30) });
            }}
          />
        )}
      </Field>
      <Field label="Canonical URL" help="Only when this content is a copy of a page elsewhere.">
        {(id) => <Input id={id} type="url" value={value.canonicalUrl ?? ""} onChange={(e) => set({ canonicalUrl: e.target.value })} placeholder="https://" />}
      </Field>
      <Field label="Open Graph image" help="Shown when the link is shared. Defaults to the featured image.">
        {() => (
          <div className="max-w-xs">
            <ImageField
              value={value.ogImageId ? (images[value.ogImageId] ?? null) : null}
              onChange={(img) => {
                if (img) onImage(img);
                set({ ogImageId: img?.id ?? null });
              }}
              aspect="aspect-[1.91/1]"
            />
          </div>
        )}
      </Field>
      <Switch checked={Boolean(value.noIndex)} onChange={(v) => set({ noIndex: v })} label="Hide from search engines" description="Adds noindex to the page." />
    </div>
  );
}
