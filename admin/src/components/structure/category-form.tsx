"use client";

import { useState, type FormEvent } from "react";
import { SeoEditor } from "@/components/content/seo-editor";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch, Textarea } from "@/components/ui/field";
import { Combobox, Panel } from "@/components/ui/kit";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { Category, MediaRef, SeoValue } from "@/types/cms";

export interface CategoryFormValue {
  name: string;
  slug: string;
  description: string;
  parentId: string | null;
  isActive: boolean;
  showInMenu: boolean;
  seo: SeoValue;
}

export const categoryTreeOptions = (categories: Category[], exclude?: string) => {
  const out: { value: string; label: string; depth: number; hint?: string }[] = [];
  const walk = (parentId: string | null, depth: number) =>
    categories
      .filter((c) => c.parentId === parentId && c.id !== exclude)
      .sort((a, b) => a.order - b.order)
      .forEach((c) => {
        out.push({ value: c.id, label: c.name, depth, hint: depth === 0 ? "Main category" : undefined });
        walk(c.id, depth + 1);
      });
  walk(null, 0);
  return out;
};

/** Create or edit a category / subcategory. */
export function CategoryForm({
  initial,
  categories,
  categoryId,
  onSaved,
  lockParent,
  submitLabel,
}: {
  initial: CategoryFormValue;
  categories: Category[];
  categoryId?: string;
  onSaved: (category: Category) => void;
  lockParent?: boolean;
  submitLabel: string;
}) {
  const toast = useToast();
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState<Record<string, MediaRef>>({});

  const set = (patch: Partial<CategoryFormValue>) => setValue((v) => ({ ...v, ...patch }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!value.name.trim()) next.name = "Name is required";
    if (value.slug.trim() && !/^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u.test(value.slug.trim())) next.slug = "Use letters, numbers and single hyphens only";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const seo = Object.values(value.seo).some((v) => (Array.isArray(v) ? v.length : v)) ? value.seo : null;
      const body = {
        name: value.name.trim(),
        ...(value.slug.trim() && { slug: value.slug.trim().toLowerCase() }),
        description: value.description.trim() || null,
        parentId: value.parentId,
        isActive: value.isActive,
        showInMenu: value.showInMenu,
        seo,
      };
      const { data, message } = categoryId
        ? await api.patch<Category>(`/cms/categories/${categoryId}`, body)
        : await api.post<Category>("/cms/categories", body);
      toast.success(message);
      onSaved(data);
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      toast.error("Could not save the category", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const path = `/news?topic=${value.slug || value.name || "…"}`;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <Panel title="Details">
          <div className="space-y-4">
            <Field label="Name" required error={errors.name}>
              {(id, d) => <Input id={id} bn aria-describedby={d} aria-invalid={Boolean(errors.name)} value={value.name} onChange={(e) => set({ name: e.target.value })} className="text-[16px]" />}
            </Field>
            <Field label="Slug" error={errors.slug} help={`Frontend route: ${path}`}>
              {(id, d) => <Input id={id} bn aria-describedby={d} value={value.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="Generated from the name" />}
            </Field>
            <Field label="Parent category" help={lockParent ? undefined : "Leave empty for a main category. Choose one to make this a subcategory."}>
              {(id) => (
                <Combobox
                  id={id}
                  bn
                  clearable={!lockParent}
                  disabled={lockParent}
                  value={value.parentId}
                  onChange={(v) => set({ parentId: v })}
                  placeholder="None (main category)"
                  options={categoryTreeOptions(categories, categoryId)}
                />
              )}
            </Field>
            <Field label="Description">
              {(id) => <Textarea id={id} bn rows={3} value={value.description} onChange={(e) => set({ description: e.target.value })} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Switch checked={value.isActive} onChange={(v) => set({ isActive: v })} label="Active" description="Inactive categories and their route disappear from the site." />
              <Switch checked={value.showInMenu} onChange={(v) => set({ showInMenu: v })} label="Show in menu" description="Listed under বিষয়সমূহ in the header menu." />
            </div>
          </div>
        </Panel>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={saving}>
            {submitLabel}
          </Button>
        </div>
      </div>
      <Panel title="SEO" description="Used on the category's topic page.">
        <SeoEditor
          value={value.seo}
          onChange={(seo) => set({ seo })}
          images={images}
          onImage={(img) => setImages((m) => ({ ...m, [img.id]: img }))}
          fallbackTitle={value.name}
          fallbackDescription={value.description}
          path={path}
          siteUrl={env.siteUrl}
        />
      </Panel>
    </form>
  );
}

/** Delete with the option to move the category's content elsewhere. */
export function DeleteCategoryDialog({ category, categories, onClose, onDeleted }: { category: Category | null; categories: Category[]; onClose: () => void; onDeleted: () => void }) {
  const toast = useToast();
  const [target, setTarget] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!category) return null;
  const hasChildren = (category.childCount ?? categories.filter((c) => c.parentId === category.id).length) > 0;
  const run = async (force: boolean) => {
    setBusy(true);
    try {
      await api.delete(`/cms/categories/${category.id}`, { query: { reassignTo: target ?? undefined, force: force || undefined } });
      toast.success("Category deleted");
      onDeleted();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Delete “${category.name}”?`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {!hasChildren && category.contentCount > 0 && (
            <Button variant="danger" loading={busy} onClick={() => run(!target)}>
              {target ? "Move content and delete" : "Delete and leave content uncategorised"}
            </Button>
          )}
          {!hasChildren && category.contentCount === 0 && (
            <Button variant="danger" loading={busy} onClick={() => run(false)}>
              Delete
            </Button>
          )}
        </>
      }
    >
      {hasChildren ? (
        <p className="text-sm">This category has subcategories. Delete or move them first.</p>
      ) : category.contentCount > 0 ? (
        <div className="space-y-3 text-sm">
          <p>
            {category.contentCount} item{category.contentCount === 1 ? " uses" : "s use"} this category. Move {category.contentCount === 1 ? "it" : "them"} to another category, or
            delete anyway and leave {category.contentCount === 1 ? "it" : "them"} without one.
          </p>
          <Combobox bn clearable value={target} onChange={setTarget} placeholder="Move content to…" options={categoryTreeOptions(categories, category.id).filter((o) => o.depth === 0)} />
          <p className="text-[12.5px] text-muted">Its topic route and any placements on it are removed too.</p>
        </div>
      ) : (
        <p className="text-sm">The category and its topic route are removed. Nothing is assigned to it.</p>
      )}
    </Modal>
  );
}
