"use client";

import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, ExternalLinkIcon, EyeIcon, EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Bn, Combobox, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { Menu, MenuNode, StructureTree } from "@/types/cms";
import { cn } from "@/utils/cn";

const TYPE_LABEL = { CUSTOM: "Custom link", PAGE: "Page", ROUTE: "Route", CATEGORY: "Category" } as const;
const SOCIAL_ICONS = ["facebook", "youtube", "x", "instagram", "tiktok", "linkedin"];
const decode = (p: string | null) => {
  try {
    return p ? decodeURIComponent(p) : "";
  } catch {
    return p ?? "";
  }
};

interface Flat {
  node: MenuNode;
  depth: number;
}

function flatten(nodes: MenuNode[], depth = 0, out: Flat[] = []): Flat[] {
  for (const node of nodes) {
    out.push({ node, depth });
    flatten(node.children, depth + 1, out);
  }
  return out;
}

function ItemDialog({ menu, item, parentId, structure, onClose, onSaved }: { menu: Menu; item: MenuNode | null; parentId: string | null; structure: StructureTree; onClose: () => void; onSaved: (m: Menu) => void }) {
  const toast = useToast();
  const [form, setForm] = useState({
    label: item?.label ?? "",
    type: item?.type ?? "PAGE",
    url: item?.type === "CUSTOM" ? (item.url ?? "") : "",
    pageId: item?.pageId ?? null,
    routeId: item?.routeId ?? null,
    categoryId: item?.categoryId ?? null,
    icon: item?.icon ?? "",
    openInNewTab: item?.openInNewTab ?? false,
    isVisible: item?.isVisible ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    if (!form.label.trim()) return setError("Give the link a label");
    setSaving(true);
    setError(null);
    try {
      const body = { ...form, label: form.label.trim(), icon: form.icon || null, url: form.type === "CUSTOM" ? form.url.trim() : null };
      const { data } = item ? await api.patch<Menu>(`/cms/menus/items/${item.id}`, body) : await api.post<Menu>(`/cms/menus/${menu.id}/items`, { ...body, parentId });
      toast.success(item ? "Menu item saved" : "Menu item added");
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const routes = structure.pages.flatMap((p) => p.routes.filter((r) => r.kind !== "ROOT").map((r) => ({ value: r.id, label: `${p.title} › ${r.label}`, hint: decode(r.path) })));
  const categories = structure.categories.map((c) => ({ value: c.id, label: c.name, hint: c.parentId ? "Subcategory" : "Category" }));

  return (
    <Modal
      open
      onClose={onClose}
      title={item ? "Edit menu item" : "Add menu item"}
      description={menu.name}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>
            {item ? "Save item" : "Add item"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}
        <Field label="Label" required>
          {(id) => <Input id={id} bn value={form.label} onChange={(e) => set({ label: e.target.value })} />}
        </Field>
        <Field label="Links to" help="Linked pages, routes and categories keep working when their URL changes, and hide when they are disabled.">
          {(id) => (
            <Select id={id} value={form.type} onChange={(e) => set({ type: e.target.value as MenuNode["type"] })}>
              {Object.entries(TYPE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {form.type === "PAGE" && (
          <Field label="Page">
            {(id) => (
              <Combobox id={id} bn value={form.pageId} onChange={(v) => set({ pageId: v })} options={structure.pages.map((p) => ({ value: p.id, label: p.title, hint: p.path }))} />
            )}
          </Field>
        )}
        {form.type === "ROUTE" && <Field label="Route">{(id) => <Combobox id={id} bn value={form.routeId} onChange={(v) => set({ routeId: v })} options={routes} />}</Field>}
        {form.type === "CATEGORY" && <Field label="Category">{(id) => <Combobox id={id} bn value={form.categoryId} onChange={(v) => set({ categoryId: v })} options={categories} />}</Field>}
        {form.type === "CUSTOM" && (
          <Field label="URL" help="A full URL, a path starting with /, # or mailto:">
            {(id) => <Input id={id} value={form.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://" />}
          </Field>
        )}
        {menu.key === "social" && (
          <Field label="Network icon">
            {(id) => (
              <Select id={id} value={form.icon} onChange={(e) => set({ icon: e.target.value })}>
                <option value="">None</option>
                {SOCIAL_ICONS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Switch checked={form.openInNewTab} onChange={(v) => set({ openInNewTab: v })} label="Open in a new tab" />
          <Switch checked={form.isVisible} onChange={(v) => set({ isVisible: v })} label="Visible" />
        </div>
      </div>
    </Modal>
  );
}

export default function MenusPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const menus = useApi<Menu[]>("/cms/menus");
  const structure = useApi<StructureTree>("/cms/structure");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ item: MenuNode | null; parentId: string | null } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (!activeId && menus.data?.[0]) setActiveId(menus.data[0].id);
  }, [menus.data, activeId]);

  if (menus.error) return <ErrorState message={menus.error} onRetry={menus.reload} />;
  if (!menus.data || !structure.data) return <LoadingBlock rows={8} />;
  const menu = menus.data.find((m) => m.id === activeId) ?? menus.data[0];
  if (!menu) return <ErrorState message="No menus exist yet. Run the seed to create them." />;
  const flat = flatten(menu.items);
  const replace = (next: Menu) => menus.setData((list) => (list ?? []).map((m) => (m.id === next.id ? next : m)));

  /** Saves the whole tree after a move. */
  const saveTree = async (tree: { id: string; parentId: string | null; order: number }[]) => {
    try {
      const { data } = await api.put<Menu>(`/cms/menus/${menu.id}/tree`, { items: tree });
      replace(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const treeFrom = (nodes: MenuNode[], parentId: string | null = null): { id: string; parentId: string | null; order: number }[] =>
    nodes.flatMap((n, order) => [{ id: n.id, parentId, order }, ...treeFrom(n.children, n.id)]);

  const siblingsOf = (node: MenuNode) => (node.parentId ? flat.find((f) => f.node.id === node.parentId)!.node.children : menu.items);

  const moveVertical = (node: MenuNode, dir: -1 | 1) => {
    const siblings = [...siblingsOf(node)];
    const i = siblings.findIndex((s) => s.id === node.id);
    const t = i + dir;
    if (t < 0 || t >= siblings.length) return;
    [siblings[i], siblings[t]] = [siblings[t]!, siblings[i]!];
    const tree = treeFrom(menu.items).map((row) => {
      const index = siblings.findIndex((s) => s.id === row.id);
      return index >= 0 ? { ...row, order: index } : row;
    });
    void saveTree(tree);
  };

  /** Indent under the previous sibling (makes a dropdown), or outdent to the parent's level. */
  const shift = (node: MenuNode, dir: "in" | "out") => {
    const tree = treeFrom(menu.items);
    if (dir === "in") {
      const siblings = siblingsOf(node);
      const prev = siblings[siblings.findIndex((s) => s.id === node.id) - 1];
      if (!prev) return;
      void saveTree(tree.map((r) => (r.id === node.id ? { ...r, parentId: prev.id, order: prev.children.length } : r)));
    } else {
      const parent = flat.find((f) => f.node.id === node.parentId)?.node;
      if (!parent) return;
      void saveTree(tree.map((r) => (r.id === node.id ? { ...r, parentId: parent.parentId, order: parent.order + 1 } : r)));
    }
  };

  const toggle = async (node: MenuNode) => {
    try {
      const { data } = await api.patch<Menu>(`/cms/menus/items/${node.id}`, { isVisible: !node.isVisible });
      replace(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (node: MenuNode) => {
    const ok = await confirm({
      title: `Remove “${node.label}”?`,
      message: node.children.length ? `Its ${node.children.length} sub-items are removed too.` : "The link disappears from the site.",
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      const { data } = await api.delete<Menu>(`/cms/menus/items/${node.id}`);
      replace(data);
      toast.success("Menu item removed");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Menus" description="Header navigation, the ফরম্যাট dropdowns, footer columns and social links. Changes go live on the site right away." />
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Menus" className="space-y-1">
          {menus.data.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveId(m.id)}
              aria-current={m.id === menu.id ? "true" : undefined}
              className={cn("block w-full rounded-md px-3 py-2 text-left", m.id === menu.id ? "bg-ink text-white" : "hover:bg-line-soft")}
            >
              <span className="block text-[13.5px] font-medium">{m.name}</span>
              <span className={cn("text-[12px]", m.id === menu.id ? "text-white/70" : "text-muted")}>{m.itemCount} items</span>
            </button>
          ))}
        </nav>
        <Panel
          title={menu.name}
          description={menu.description}
          actions={
            <Button size="sm" variant="primary" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setDialog({ item: null, parentId: null })}>
              Add item
            </Button>
          }
          bodyClassName="p-0"
        >
          {flat.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted">This menu is empty.</p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {flat.map(({ node, depth }) => {
                const siblings = siblingsOf(node);
                const index = siblings.findIndex((s) => s.id === node.id);
                return (
                  <li key={node.id} className={cn("flex items-center gap-2 py-2 pr-3", !node.isVisible && "bg-paper/70")} style={{ paddingLeft: 16 + depth * 28 }}>
                    {depth > 0 && <span className="text-faint">└</span>}
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <Bn className={cn("text-[14.5px] font-medium", !node.isVisible && "text-muted line-through")}>{node.label}</Bn>
                        <Badge tone="outline">{TYPE_LABEL[node.type]}</Badge>
                        {node.icon && <Badge tone="neutral">{node.icon}</Badge>}
                        {!node.targetLive && <Badge tone="warn">Target disabled</Badge>}
                        {node.openInNewTab && <ExternalLinkIcon className="h-3.5 w-3.5 text-muted" aria-label="Opens in a new tab" />}
                      </span>
                      <span className="block truncate font-mono text-[11.5px] text-muted">{decode(node.url) || "no URL"}</span>
                    </span>
                    <span className="flex shrink-0 items-center">
                      <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => moveVertical(node, -1)}>
                        <ArrowUpIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === siblings.length - 1} onClick={() => moveVertical(node, 1)}>
                        <ArrowDownIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Move out of the dropdown" disabled={depth === 0} onClick={() => shift(node, "out")}>
                        <ArrowLeftIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Move into the item above (dropdown)" disabled={index === 0 || depth >= 2} onClick={() => shift(node, "in")}>
                        <ArrowRightIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={node.isVisible ? "Hide" : "Show"} onClick={() => toggle(node)}>
                        {node.isVisible ? <EyeIcon className="h-4 w-4" /> : <EyeOffIcon className="h-4 w-4" />}
                      </Button>
                      {depth < 2 && (
                        <Button size="icon" variant="ghost" aria-label="Add a sub-item" onClick={() => setDialog({ item: null, parentId: node.id })}>
                          <PlusIcon className="h-4 w-4" />
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" aria-label="Edit" onClick={() => setDialog({ item: node, parentId: node.parentId })}>
                        <PencilIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Remove" onClick={() => remove(node)}>
                        <Trash2Icon className="h-4 w-4" />
                      </Button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
      {dialog && <ItemDialog menu={menu} item={dialog.item} parentId={dialog.parentId} structure={structure.data} onClose={() => setDialog(null)} onSaved={replace} />}
    </div>
  );
}
