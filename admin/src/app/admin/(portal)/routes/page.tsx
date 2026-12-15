"use client";

import { ExternalLinkIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Bn, DropdownMenu, EmptyState, ErrorState, PageHeader, Panel, SearchInput, Table, Td, Th } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { PageRoute, SitePage } from "@/types/cms";

const KIND_LABEL = { ROOT: "Main", TAB: "Tab", TOPIC: "Category" } as const;
const decode = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};

function RouteDialog({ route, pages, onClose, onSaved }: { route: PageRoute | "new"; pages: SitePage[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const isNew = route === "new";
  const [pageId, setPageId] = useState(isNew ? (pages.find((p) => p.key === "news")?.id ?? pages[0]?.id ?? "") : route.pageId);
  const [key, setKey] = useState(isNew ? "" : route.key);
  const [label, setLabel] = useState(isNew ? "" : route.label);
  const [isActive, setIsActive] = useState(isNew ? true : route.isActive);
  const [filterJson, setFilterJson] = useState(!isNew && route.filter ? JSON.stringify(route.filter, null, 2) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const locked = !isNew && route.kind === "TOPIC";

  const save = async () => {
    const next: Record<string, string> = {};
    if (!label.trim()) next.label = "Label is required";
    if (isNew && !/^[a-z0-9][a-z0-9-]*$/.test(key)) next.key = "Lowercase letters, numbers and hyphens";
    let filter: unknown = undefined;
    if (filterJson.trim()) {
      try {
        filter = JSON.parse(filterJson);
      } catch {
        next.filter = "This is not valid JSON";
      }
    } else filter = null;
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      if (isNew) await api.post("/cms/routes", { pageId, key, label: label.trim(), filter, isActive });
      else await api.patch(`/cms/routes/${route.id}`, locked ? { isActive } : { label: label.trim(), isActive, ...(route.kind === "TAB" && { filter }) });
      toast.success(isNew ? "Route created" : "Route saved");
      onSaved();
      onClose();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const page = pages.find((p) => p.id === pageId);
  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? "New tab route" : `Route ${decode(route.path)}`}
      description={locked ? "Category routes follow their category. Rename the category to change it." : "A tab route is a filtered view of its page."}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>
            {isNew ? "Create route" : "Save route"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {isNew && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Page">
              {(id) => (
                <Select id={id} value={pageId} onChange={(e) => setPageId(e.target.value)}>
                  {pages
                    .filter((p) => p.key !== "home" && p.key !== "special")
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.path})
                      </option>
                    ))}
                </Select>
              )}
            </Field>
            <Field label="Key" error={errors.key} help={page ? `URL: ${page.path}?${page.key === "video" ? "cat" : "tab"}=${key || "…"}` : undefined}>
              {(id) => <Input id={id} value={key} onChange={(e) => setKey(e.target.value.toLowerCase())} className="font-mono" />}
            </Field>
          </div>
        )}
        <Field label="Label" error={errors.label} help="Shown as the tab name.">
          {(id) => <Input id={id} bn value={label} disabled={locked} onChange={(e) => setLabel(e.target.value)} />}
        </Field>
        {(isNew || route.kind === "TAB") && (
          <Field label="Filter (JSON)" error={errors.filter} help='Which content belongs on this tab, e.g. {"subtype": "report"} or {"data": {"region": "national"}} or {"categoryId": "…"}. Placements must match it.'>
            {(id) => <Textarea id={id} rows={4} value={filterJson} onChange={(e) => setFilterJson(e.target.value)} className="font-mono text-[12.5px]" />}
          </Field>
        )}
        <Switch checked={isActive} onChange={setIsActive} disabled={!isNew && route.kind === "ROOT"} label="Active" description="Inactive routes disappear from tab bars and can't receive placements." />
      </div>
    </Modal>
  );
}

function RoutesList() {
  const params = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const manage = can("structure.manage");
  const [pageId, setPageId] = useState(params.get("pageId") ?? "");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [editing, setEditing] = useState<PageRoute | "new" | null>(null);
  const q = useDebounced(search);
  const routes = useApi<PageRoute[]>("/cms/routes", { pageId: pageId || undefined, kind: kind || undefined, search: q || undefined });
  const pages = useApi<SitePage[]>("/cms/pages");

  const toggle = async (route: PageRoute, isActive: boolean) => {
    try {
      await api.patch(`/cms/routes/${route.id}`, { isActive });
      toast.success(isActive ? "Route enabled" : "Route disabled");
      await routes.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  const remove = async (route: PageRoute) => {
    if (!(await confirm({ title: `Delete ${decode(route.path)}?`, message: "Its placements are removed too.", confirmLabel: "Delete" }))) return;
    try {
      await api.delete(`/cms/routes/${route.id}`);
      toast.success("Route deleted");
      await routes.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Routes"
        description="Every URL the site serves: each page's main route, its tabs, and one route per category. Content is placed on routes."
        actions={
          manage && (
            <Button variant="primary" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setEditing("new")}>
              New tab route
            </Button>
          )
        }
      />
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search label or path" className="sm:w-72" />
          <Select aria-label="Page" value={pageId} onChange={(e) => setPageId(e.target.value)} className="sm:w-52">
            <option value="">All pages</option>
            {(pages.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Select>
          <Select aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value)} className="sm:w-40">
            <option value="">All kinds</option>
            <option value="ROOT">Main</option>
            <option value="TAB">Tabs</option>
            <option value="TOPIC">Categories</option>
          </Select>
        </div>
        {routes.loading && !routes.data ? (
          <LoadingBlock rows={8} />
        ) : routes.error ? (
          <ErrorState message={routes.error} onRetry={routes.reload} />
        ) : !routes.data?.length ? (
          <EmptyState title="No routes match" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Route</Th>
                <Th>Path</Th>
                <Th>Page</Th>
                <Th>Kind</Th>
                <Th className="text-right">Placements</Th>
                <Th>Active</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {routes.data.map((r) => (
                <tr key={r.id} className="hover:bg-paper/60">
                  <Td>
                    <Bn className="text-[14.5px] font-medium">{r.label}</Bn>
                    {r.category && <span className="block text-[12px] text-muted">{r.category.parentId ? "Subcategory route" : "Category route"}</span>}
                  </Td>
                  <Td className="font-mono text-[12px] text-muted">{decode(r.path)}</Td>
                  <Td>
                    <Link className="hover:text-brand" href={`/admin/pages/${r.page?.id}`}>
                      <Bn>{r.page?.title}</Bn>
                    </Link>
                  </Td>
                  <Td>
                    <Badge tone={r.kind === "TOPIC" ? "brand" : r.kind === "ROOT" ? "neutral" : "outline"}>{KIND_LABEL[r.kind]}</Badge>
                  </Td>
                  <Td className="tnum text-right">{r.placementCount}</Td>
                  <Td>
                    <Switch checked={r.isActive} disabled={!manage || r.kind === "ROOT"} onChange={(v) => toggle(r, v)} />
                  </Td>
                  <Td>
                    <DropdownMenu
                      actions={[
                        { label: "Edit", icon: <PencilIcon />, hidden: !manage, onSelect: () => setEditing(r) },
                        { label: "Open on site", icon: <ExternalLinkIcon />, onSelect: () => window.open(`${env.siteUrl}${r.path}`, "_blank") },
                        { label: "Delete", icon: <Trash2Icon />, danger: true, hidden: !manage || r.kind !== "TAB", onSelect: () => remove(r) },
                      ]}
                    />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
      {editing && <RouteDialog route={editing} pages={pages.data ?? []} onClose={() => setEditing(null)} onSaved={() => void routes.reload()} />}
    </div>
  );
}

export default function RoutesPage() {
  return (
    <Suspense>
      <RoutesList />
    </Suspense>
  );
}
