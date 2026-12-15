"use client";

import { AlertTriangleIcon, CheckCircle2Icon, PencilIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { SeoEditor } from "@/components/content/seo-editor";
import { ImageField } from "@/components/media/media-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { Bn, ErrorState, PageHeader, Pagination, Panel, SearchInput, Table, Tabs, Td, Th } from "@/components/ui/kit";
import { Modal } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { MediaRef, SeoValue } from "@/types/cms";

interface Scored {
  id: string;
  seo: SeoValue | null;
  issues: string[];
  score: number;
  effectiveTitle: string;
  effectiveDescription: string;
}

type PageRow = Scored & { key: string; title: string; path: string };
type CategoryRow = Scored & { name: string; slug: string; parentId: string | null };
type ContentRow = Scored & { title: string; slug: string; type: string; href: string | null };

interface Overview {
  pages: PageRow[];
  categories: CategoryRow[];
  content: { published: number; missingDescription: number; withoutCustomSeo: number };
  images: Record<string, MediaRef>;
}

function Score({ score, issues }: { score: number; issues: string[] }) {
  return (
    <span className="flex items-center gap-2" title={issues.join("\n") || "No issues"}>
      {issues.length === 0 ? <CheckCircle2Icon className="h-4 w-4 text-ok" /> : <AlertTriangleIcon className={score < 50 ? "h-4 w-4 text-danger" : "h-4 w-4 text-warn"} />}
      <span className="tnum">{score}</span>
      {issues[0] && <span className="hidden max-w-xs truncate text-[12px] text-muted lg:inline">{issues[0]}{issues.length > 1 ? ` +${issues.length - 1}` : ""}</span>}
    </span>
  );
}

function EditSeo({ target, images, onClose, onSaved }: { target: { kind: "pages" | "categories" | "content"; id: string; title: string; seo: SeoValue | null; path: string | null; description?: string }; images: Record<string, MediaRef>; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [seo, setSeo] = useState<SeoValue>(target.seo ?? {});
  const [imgs, setImgs] = useState(images);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const has = Object.values(seo).some((v) => (Array.isArray(v) ? v.length : v));
      await api.patch(`/cms/seo/${target.kind}/${target.id}`, { seo: has ? seo : null });
      toast.success("SEO saved");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={<Bn className="text-[17px]">{target.title}</Bn>}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>
            Save SEO
          </Button>
        </>
      }
    >
      <SeoEditor value={seo} onChange={setSeo} images={imgs} onImage={(i) => setImgs((m) => ({ ...m, [i.id]: i }))} fallbackTitle={target.title} fallbackDescription={target.description} path={target.path} siteUrl={env.siteUrl} />
    </Modal>
  );
}

function Defaults() {
  const toast = useToast();
  const { data, error, reload } = useApi<{ seo: Record<string, unknown>; images: Record<string, MediaRef> }>("/cms/settings");
  const [form, setForm] = useState({ defaultTitle: "", titleTemplate: "", defaultDescription: "", keywords: "", siteUrl: "", twitterHandle: "", ogImageId: null as string | null });
  const [og, setOg] = useState<MediaRef | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!data) return;
    const s = data.seo as Record<string, string | string[] | null>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    setForm({
      defaultTitle: String(s.defaultTitle ?? ""),
      titleTemplate: String(s.titleTemplate ?? ""),
      defaultDescription: String(s.defaultDescription ?? ""),
      keywords: ((s.keywords as string[]) ?? []).join(", "),
      siteUrl: String(s.siteUrl ?? ""),
      twitterHandle: String(s.twitterHandle ?? ""),
      ogImageId: (s.ogImageId as string) ?? null,
    });
    setOg(s.ogImageId ? (data.images[s.ogImageId as string] ?? null) : null);
  }, [data]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingBlock />;
  const save = async () => {
    setSaving(true);
    try {
      await api.put("/cms/settings/seo", { ...form, keywords: form.keywords.split(",").map((k) => k.trim()).filter(Boolean) });
      toast.success("Default SEO saved");
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Panel title="Site-wide defaults" description="Used wherever a page or item has no SEO of its own.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Default title">{(id) => <Input id={id} bn value={form.defaultTitle} onChange={(e) => setForm((f) => ({ ...f, defaultTitle: e.target.value }))} />}</Field>
        <Field label="Title template" help="%s is replaced by the page title.">
          {(id) => <Input id={id} bn value={form.titleTemplate} onChange={(e) => setForm((f) => ({ ...f, titleTemplate: e.target.value }))} />}
        </Field>
        <Field label="Default meta description" className="lg:col-span-2">
          {(id) => <Textarea id={id} bn value={form.defaultDescription} onChange={(e) => setForm((f) => ({ ...f, defaultDescription: e.target.value }))} />}
        </Field>
        <Field label="Keywords" help="Separate with commas.">{(id) => <Input id={id} bn value={form.keywords} onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))} />}</Field>
        <Field label="Site URL" help="The live domain, for absolute share links.">{(id) => <Input id={id} value={form.siteUrl} onChange={(e) => setForm((f) => ({ ...f, siteUrl: e.target.value }))} placeholder="https://" />}</Field>
        <Field label="X (Twitter) handle">{(id) => <Input id={id} value={form.twitterHandle} onChange={(e) => setForm((f) => ({ ...f, twitterHandle: e.target.value }))} placeholder="@abaha" />}</Field>
        <Field label="Default share image">
          {() => (
            <div className="max-w-xs">
              <ImageField value={og} aspect="aspect-[1.91/1]" onChange={(img) => (setOg(img), setForm((f) => ({ ...f, ogImageId: img?.id ?? null })))} />
            </div>
          )}
        </Field>
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="primary" loading={saving} onClick={save}>
          Save defaults
        </Button>
      </div>
    </Panel>
  );
}

function ContentSeo({ images, onEdit }: { images: Record<string, MediaRef>; onEdit: (row: ContentRow) => void }) {
  const [search, setSearch] = useState("");
  const [issues, setIssues] = useState(false);
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const list = useApi<ContentRow[]>("/cms/seo/content", { page, limit: 25, search: q || undefined, issues: issues || undefined });
  void images;
  return (
    <Panel bodyClassName="p-0">
      <div className="flex flex-col gap-2 border-b border-line-soft p-3 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search published content" className="sm:w-80" />
        <Checkbox checked={issues} onChange={(v) => (setIssues(v), setPage(1))} label="Only items with issues (this page)" />
      </div>
      {list.loading && !list.data ? (
        <LoadingBlock />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Content</Th>
              <Th>Search title</Th>
              <Th>Score</Th>
              <Th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {(list.data ?? []).map((row) => (
              <tr key={row.id} className="hover:bg-paper/60">
                <Td className="max-w-sm">
                  <Bn className="line-clamp-1 font-medium">{row.title}</Bn>
                  <span className="font-mono text-[11.5px] text-muted">{row.href ? decodeURIComponent(row.href) : row.slug}</span>
                </Td>
                <Td className="max-w-xs">
                  <Bn className="line-clamp-1 text-[13px] text-ink-2">{row.effectiveTitle}</Bn>
                </Td>
                <Td>
                  <Score score={row.score} issues={row.issues} />
                </Td>
                <Td>
                  <Button size="icon" variant="ghost" aria-label="Edit SEO" onClick={() => onEdit(row)}>
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination meta={list.meta} onPage={setPage} />
    </Panel>
  );
}

export default function SeoPage() {
  const [tab, setTab] = useState("pages");
  const overview = useApi<Overview>("/cms/seo/overview");
  const [editing, setEditing] = useState<Parameters<typeof EditSeo>[0]["target"] | null>(null);

  if (overview.error) return <ErrorState message={overview.error} onRetry={overview.reload} />;
  if (!overview.data) return <LoadingBlock rows={8} />;
  const o = overview.data;

  return (
    <div className="space-y-5">
      <PageHeader title="SEO" description="Titles, descriptions and share images for every page, category and published item." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Pages with issues", o.pages.filter((p) => p.issues.length).length, o.pages.length],
          ["Categories with issues", o.categories.filter((c) => c.issues.length).length, o.categories.length],
          ["Published items", o.content.published, null],
          ["Items without a summary", o.content.missingDescription, o.content.published],
        ].map(([label, value, of]) => (
          <div key={String(label)} className="rounded-lg border border-line bg-surface px-4 py-3">
            <p className="text-[12.5px] text-muted">{label}</p>
            <p className="tnum mt-1 text-[22px] font-semibold">
              {value}
              {of !== null && <span className="text-[14px] font-normal text-faint"> / {of}</span>}
            </p>
          </div>
        ))}
      </div>
      <Tabs
        items={[
          { key: "pages", label: "Pages" },
          { key: "categories", label: "Categories" },
          { key: "content", label: "Content" },
          { key: "defaults", label: "Site defaults" },
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === "defaults" && <Defaults />}
      {tab === "content" && (
        <ContentSeo
          images={o.images}
          onEdit={(row) => setEditing({ kind: "content", id: row.id, title: row.title, seo: row.seo, path: row.href, description: row.effectiveDescription })}
        />
      )}
      {(tab === "pages" || tab === "categories") && (
        <Panel bodyClassName="p-0">
          <Table>
            <thead>
              <tr>
                <Th>{tab === "pages" ? "Page" : "Category"}</Th>
                <Th>Search title</Th>
                <Th>Description</Th>
                <Th>Score</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {(tab === "pages" ? o.pages : o.categories).map((row) => {
                const title = "title" in row ? row.title : row.name;
                const path = "path" in row ? row.path : `/news?topic=${row.slug}`;
                return (
                  <tr key={row.id} className="hover:bg-paper/60">
                    <Td>
                      <Bn className="font-medium">{title}</Bn>
                      {"parentId" in row && row.parentId && <Badge tone="outline" className="ml-2">Sub</Badge>}
                      <span className="block font-mono text-[11.5px] text-muted">{path}</span>
                    </Td>
                    <Td className="max-w-xs">
                      <Bn className="line-clamp-1 text-[13px]">{row.effectiveTitle}</Bn>
                    </Td>
                    <Td className="max-w-xs">
                      <Bn className="line-clamp-1 text-[13px] text-muted">{row.effectiveDescription || "None"}</Bn>
                    </Td>
                    <Td>
                      <Score score={row.score} issues={row.issues} />
                    </Td>
                    <Td>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Edit SEO"
                        onClick={() => setEditing({ kind: tab === "pages" ? "pages" : "categories", id: row.id, title, seo: row.seo, path, description: row.effectiveDescription })}
                      >
                        <PencilIcon className="h-4 w-4" />
                      </Button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Panel>
      )}
      {editing && <EditSeo target={editing} images={o.images} onClose={() => setEditing(null)} onSaved={() => void overview.reload()} />}
    </div>
  );
}
