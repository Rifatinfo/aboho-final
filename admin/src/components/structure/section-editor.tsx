"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Bn } from "@/components/ui/kit";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { ContentType, ContentTypeDef, PageRoute, PageSection, SectionSort, SectionSource } from "@/types/cms";

export const SOURCE_HELP: Record<SectionSource, string> = {
  MANUAL: "Shows only content placed in it.",
  HYBRID: "Placed content first, then the newest matching content fills the rest.",
  AUTO: "Fills itself (e.g. most read). Placed content is pinned on top.",
};

interface Draft {
  name: string;
  description: string;
  layout: string;
  allowedTypes: ContentType[];
  routeKeys: string[];
  maxItems: string;
  source: SectionSource;
  sort: SectionSort;
  isVisible: boolean;
  filterJson: string;
}

/** Create or edit a section. Core sections can be reconfigured and hidden, not deleted. */
export function SectionEditor({
  open,
  onClose,
  onSaved,
  pageId,
  routes,
  section,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  pageId: string;
  routes: PageRoute[];
  section?: PageSection | null;
}) {
  const toast = useToast();
  const types = useApi<ContentTypeDef[]>(open ? "/cms/content/types" : null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    setErrors({});
    setDraft({
      name: section?.name ?? "",
      description: section?.description ?? "",
      layout: section?.layout ?? "",
      allowedTypes: section?.allowedTypes ?? ["ARTICLE"],
      routeKeys: section?.routeKeys ?? [],
      maxItems: section?.maxItems ? String(section.maxItems) : "",
      source: section?.source ?? "HYBRID",
      sort: section?.sort ?? "LATEST",
      isVisible: section?.isVisible ?? true,
      filterJson: section?.filter ? JSON.stringify(section.filter, null, 2) : "",
    });
  }, [open, section]);

  if (!draft) return null;
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const tabRoutes = routes.filter((r) => r.kind !== "TOPIC");

  const save = async () => {
    const next: Record<string, string> = {};
    if (!draft.name.trim()) next.name = "Name is required";
    if (!draft.allowedTypes.length) next.allowedTypes = "Allow at least one content type";
    if (draft.maxItems && (!/^\d+$/.test(draft.maxItems) || Number(draft.maxItems) < 1)) next.maxItems = "Use a whole number, or leave empty for no limit";
    let filter: unknown = null;
    if (draft.filterJson.trim()) {
      try {
        filter = JSON.parse(draft.filterJson);
      } catch {
        next.filter = "This is not valid JSON";
      }
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const body = {
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        layout: draft.layout.trim() || null,
        allowedTypes: draft.allowedTypes,
        routeKeys: draft.routeKeys,
        maxItems: draft.maxItems ? Number(draft.maxItems) : null,
        source: draft.source,
        sort: draft.sort,
        isVisible: draft.isVisible,
        filter,
      };
      if (section) await api.patch(`/cms/sections/${section.id}`, body);
      else await api.post("/cms/sections", { ...body, pageId });
      toast.success(section ? "Section saved" : "Section created");
      onSaved();
      onClose();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      toast.error("Could not save the section", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={section ? `Section: ${section.name}` : "New custom section"}
      description={section?.isCore ? "Part of the site's design. You can change what it shows, or hide it." : "Custom sections render below the page's built-in sections as a card grid."}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>
            {section ? "Save section" : "Create section"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name" required error={errors.name}>
            {(id) => <Input id={id} value={draft.name} onChange={(e) => set({ name: e.target.value })} />}
          </Field>
          <Field label="Layout note" help="How it looks on the page (shown in the placement picker).">
            {(id) => <Input id={id} value={draft.layout} onChange={(e) => set({ layout: e.target.value })} />}
          </Field>
        </div>
        <Field label="Description">{(id) => <Textarea id={id} rows={2} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        <Field label="Content types it shows" required error={errors.allowedTypes} help="Content of other types can never be placed here.">
          {() => (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {(types.data ?? []).map((t) => (
                <Checkbox
                  key={t.type}
                  checked={draft.allowedTypes.includes(t.type)}
                  onChange={(v) => set({ allowedTypes: v ? [...draft.allowedTypes, t.type] : draft.allowedTypes.filter((x) => x !== t.type) })}
                  label={
                    <span>
                      {t.label} <Bn className="text-muted">{t.labelBn}</Bn>
                    </span>
                  }
                />
              ))}
            </div>
          )}
        </Field>
        <Field label="Appears on" help="Leave all unchecked to show it on every route of the page.">
          {() => (
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {tabRoutes.map((r) => (
                <Checkbox
                  key={r.key}
                  checked={draft.routeKeys.includes(r.key)}
                  onChange={(v) => set({ routeKeys: v ? [...draft.routeKeys, r.key] : draft.routeKeys.filter((k) => k !== r.key) })}
                  label={<Bn>{r.label}</Bn>}
                />
              ))}
            </div>
          )}
        </Field>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="How it fills" help={SOURCE_HELP[draft.source]}>
            {(id) => (
              <Select id={id} value={draft.source} onChange={(e) => set({ source: e.target.value as SectionSource })}>
                <option value="MANUAL">Manual</option>
                <option value="HYBRID">Placed + automatic</option>
                <option value="AUTO">Automatic</option>
              </Select>
            )}
          </Field>
          <Field label="Automatic order">
            {(id) => (
              <Select id={id} value={draft.sort} onChange={(e) => set({ sort: e.target.value as SectionSort })} disabled={draft.source === "MANUAL"}>
                <option value="LATEST">Newest first</option>
                <option value="POPULAR">Most viewed first</option>
              </Select>
            )}
          </Field>
          <Field label="Maximum items" error={errors.maxItems} help="Empty = no limit.">
            {(id) => <Input id={id} inputMode="numeric" value={draft.maxItems} onChange={(e) => set({ maxItems: e.target.value })} />}
          </Field>
        </div>
        <Field
          label="Advanced filter (JSON)"
          error={errors.filter}
          help='Optional. Keys: subtype, data (e.g. {"trending": true}), authorSlug, excludeAuthorSlug, ignoreRouteFilter, allowDuplicates.'
        >
          {(id) => <Textarea id={id} rows={4} value={draft.filterJson} onChange={(e) => set({ filterJson: e.target.value })} className="font-mono text-[12.5px]" />}
        </Field>
        <Switch checked={draft.isVisible} onChange={(v) => set({ isVisible: v })} label="Visible on the site" description="Hidden sections keep their placements but render nothing." />
      </div>
    </Modal>
  );
}
