"use client";

import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, ExternalLinkIcon, EyeOffIcon, PencilIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { SeoEditor } from "@/components/content/seo-editor";
import { PlacementManager, type SectionPlacement } from "@/components/structure/placement-manager";
import { SectionEditor, SOURCE_HELP } from "@/components/structure/section-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Bn, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { MediaRef, PageSection, SeoValue, SitePage } from "@/types/cms";
import { cn } from "@/utils/cn";

const decode = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};

function SectionRow({ page, section, routeId, index, count, onMove, onEdit, canManage }: { page: SitePage; section: PageSection; routeId: string; index: number; count: number; onMove: (d: -1 | 1) => void; onEdit: () => void; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const route = page.routes.find((r) => r.id === routeId)!;
  const placements = useApi<{ placements: SectionPlacement[] }>(open ? `/cms/sections/${section.id}` : null, { routeId });
  return (
    <li className={cn("rounded-md border bg-surface", section.isVisible ? "border-line" : "border-dashed border-line")}>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <ChevronDownIcon className={cn("h-4 w-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className={cn("font-medium", !section.isVisible && "text-muted")}>{section.name}</span>
              {!section.isCore && <Badge tone="brand">Custom</Badge>}
              {!section.isVisible && (
                <Badge tone="warn">
                  <EyeOffIcon className="h-3 w-3" /> Hidden
                </Badge>
              )}
            </span>
            <span className="block truncate text-[12.5px] text-muted">
              {section.layout} · {SOURCE_HELP[section.source]}
              {section.maxItems ? ` Up to ${section.maxItems}.` : ""}
            </span>
          </span>
        </button>
        <Badge tone="outline">{section.placementCount} placed</Badge>
        {canManage && (
          <span className="flex">
            <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => onMove(-1)}>
              <ArrowUpIcon className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === count - 1} onClick={() => onMove(1)}>
              <ArrowDownIcon className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Edit section" onClick={onEdit}>
              <PencilIcon className="h-4 w-4" />
            </Button>
          </span>
        )}
      </div>
      {open && (
        <div className="border-t border-line-soft p-3">
          {placements.data ? (
            <PlacementManager
              sectionId={section.id}
              sectionKey={section.key}
              pageKey={page.key}
              route={route}
              placements={placements.data.placements}
              allowedTypes={section.allowedTypes}
              maxItems={section.maxItems}
              onChanged={placements.reload}
            />
          ) : (
            <LoadingBlock rows={2} />
          )}
        </div>
      )}
    </li>
  );
}

export default function PageDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const { can } = useAuth();
  const { data: page, error, reload } = useApi<SitePage>(`/cms/pages/${id}`);
  const [routeId, setRouteId] = useState<string>("");
  const [form, setForm] = useState({ title: "", description: "", isVisible: true });
  const [seo, setSeo] = useState<SeoValue>({});
  const [images, setImages] = useState<Record<string, MediaRef>>({});
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<PageSection | null | "new">(null);
  const manage = can("structure.manage");

  useEffect(() => {
    if (!page) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    setForm({ title: page.title, description: page.description ?? "", isVisible: page.isVisible });
    setSeo(page.seo ?? {});
    setRouteId((current) => current || page.routes.find((r) => r.kind === "ROOT")?.id || "");
  }, [page]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!page) return <LoadingBlock rows={8} />;

  const route = page.routes.find((r) => r.id === routeId);
  const sections = page.sections.filter((s) => !route || s.routeKeys.length === 0 || s.routeKeys.includes(route.key));

  const save = async () => {
    setSaving(true);
    try {
      const hasSeo = Object.values(seo).some((v) => (Array.isArray(v) ? v.length : v));
      if (manage) await api.patch(`/cms/pages/${id}`, { title: form.title, description: form.description || null, isVisible: form.isVisible, seo: hasSeo ? seo : null });
      else if (can("seo.manage")) await api.patch(`/cms/seo/pages/${id}`, { seo: hasSeo ? seo : null });
      toast.success("Page saved");
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const list = [...page.sections];
    const a = list.findIndex((s) => s.id === sections[index]!.id);
    const b = list.findIndex((s) => s.id === sections[index + dir]!.id);
    [list[a], list[b]] = [list[b]!, list[a]!];
    try {
      await api.post("/cms/sections/reorder", { items: list.map((s, order) => ({ id: s.id, order })) });
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={<Bn className="text-[24px] font-bold">{page.title}</Bn>}
        description={<span className="font-mono">{page.path}</span>}
        actions={
          <a href={`${env.siteUrl}${page.path}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-brand hover:bg-brand-soft">
            <ExternalLinkIcon className="h-4 w-4" /> View on site
          </a>
        }
      />

      <Panel
        title="Page map"
        description="Sections in the order the page renders them. Open one to manage what's placed in it on the chosen route."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label="Route" value={routeId} onChange={(e) => setRouteId(e.target.value)} className="h-8 w-56 text-[13px]">
              {page.routes
                .filter((r) => r.isActive)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.kind === "TOPIC" ? `Category: ${r.label}` : r.label} — {decode(r.path)}
                  </option>
                ))}
            </Select>
            {manage && (
              <Button size="sm" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setEditing("new")}>
                Custom section
              </Button>
            )}
          </div>
        }
      >
        <div className="mb-2 h-2.5 rounded-sm bg-line" aria-hidden="true" title="Site header" />
        <ul className="space-y-2">
          {sections.map((section, index) => (
            <SectionRow
              key={`${section.id}-${routeId}`}
              page={page}
              section={section}
              routeId={routeId}
              index={index}
              count={sections.length}
              canManage={manage}
              onMove={(d) => move(index, d)}
              onEdit={() => setEditing(section)}
            />
          ))}
        </ul>
        <div className="mt-2 h-2.5 rounded-sm bg-line" aria-hidden="true" title="Site footer" />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Page settings">
          <div className="space-y-4">
            <Field label="Title" help="Used in the browser tab and in menus that link to this page.">
              {(fid) => <Input id={fid} bn value={form.title} disabled={!manage} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />}
            </Field>
            <Field label="Description" help="Shown under the page heading and used as the default meta description.">
              {(fid) => <Textarea id={fid} bn rows={3} value={form.description} disabled={!manage} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />}
            </Field>
            <Switch
              checked={form.isVisible}
              disabled={!manage || page.key === "home"}
              onChange={(v) => setForm((f) => ({ ...f, isVisible: v }))}
              label="Visible"
              description={page.key === "home" ? "The home page is always visible." : "Hidden pages answer “not found” and disappear from menus."}
            />
          </div>
        </Panel>
        <Panel title="SEO">
          <SeoEditor value={seo} onChange={setSeo} images={images} onImage={(img) => setImages((m) => ({ ...m, [img.id]: img }))} fallbackTitle={form.title} fallbackDescription={form.description} path={page.path} siteUrl={env.siteUrl} />
        </Panel>
      </div>
      {(manage || can("seo.manage")) && (
        <div className="flex justify-end">
          <Button variant="primary" loading={saving} onClick={save}>
            Save page
          </Button>
        </div>
      )}

      <Panel title="Routes of this page" actions={<Link href={`/admin/routes?pageId=${page.id}`} className="text-[12.5px] font-medium text-brand hover:underline">Manage routes</Link>} bodyClassName="p-0">
        <ul className="divide-y divide-line-soft">
          {page.routes.slice(0, 12).map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[13px]">
              <span className="flex items-center gap-2">
                <Bn className="text-[14px]">{r.label}</Bn>
                {r.kind === "TOPIC" && <Badge tone="brand">Category</Badge>}
                {!r.isActive && <Badge tone="warn">Disabled</Badge>}
              </span>
              <span className="font-mono text-[12px] text-muted">{decode(r.path)}</span>
            </li>
          ))}
          {page.routes.length > 12 && <li className="px-4 py-2 text-[12.5px] text-muted">and {page.routes.length - 12} more</li>}
        </ul>
      </Panel>

      <SectionEditor
        open={editing !== null}
        onClose={() => setEditing(null)}
        onSaved={() => void reload()}
        pageId={page.id}
        routes={page.routes}
        section={editing === "new" ? null : editing}
      />
    </div>
  );
}
