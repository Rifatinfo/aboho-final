"use client";

import { ListTreeIcon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SectionEditor, SOURCE_HELP } from "@/components/structure/section-editor";
import { Badge } from "@/components/ui/badge";
import { Select, Switch } from "@/components/ui/field";
import { Bn, DropdownMenu, EmptyState, ErrorState, PageHeader, Panel, Table, Td, Th } from "@/components/ui/kit";
import { useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import type { ContentTypeDef, PageSection, SitePage, StructureTree } from "@/types/cms";

const SOURCE_LABEL = { MANUAL: "Manual", HYBRID: "Placed + auto", AUTO: "Automatic" } as const;

export default function SectionsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const manage = can("structure.manage");
  const [pageId, setPageId] = useState("");
  const [type, setType] = useState("");
  const [editing, setEditing] = useState<PageSection | null>(null);
  const sections = useApi<PageSection[]>("/cms/sections", { pageId: pageId || undefined, type: type || undefined });
  const tree = useApi<StructureTree>("/cms/structure");
  const types = useApi<ContentTypeDef[]>("/cms/content/types");
  const label = (t: string) => types.data?.find((d) => d.type === t)?.label ?? t;

  const patch = async (s: PageSection, body: Partial<PageSection>, message: string) => {
    try {
      await api.patch(`/cms/sections/${s.id}`, body);
      toast.success(message);
      await sections.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  const remove = async (s: PageSection) => {
    if (!(await confirm({ title: `Delete “${s.name}”?`, message: "Its placements are removed. The content itself stays.", confirmLabel: "Delete" }))) return;
    try {
      await api.delete(`/cms/sections/${s.id}`);
      toast.success("Section deleted");
      await sections.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const editingPage: SitePage | undefined = editing ? tree.data?.pages.find((p) => p.id === editing.pageId) : undefined;

  return (
    <div>
      <PageHeader title="Sections" description="The blocks each page renders. A section decides which content types it accepts, how many items it shows, and whether it fills itself." />
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 sm:flex-row">
          <Select aria-label="Page" value={pageId} onChange={(e) => setPageId(e.target.value)} className="sm:w-52">
            <option value="">All pages</option>
            {(tree.data?.pages ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Select>
          <Select aria-label="Accepts" value={type} onChange={(e) => setType(e.target.value)} className="sm:w-56">
            <option value="">Accepting any type</option>
            {(types.data ?? []).map((t) => (
              <option key={t.type} value={t.type}>
                Accepts {t.label}
              </option>
            ))}
          </Select>
        </div>
        {sections.loading && !sections.data ? (
          <LoadingBlock rows={10} />
        ) : sections.error ? (
          <ErrorState message={sections.error} onRetry={sections.reload} />
        ) : !sections.data?.length ? (
          <EmptyState icon={<ListTreeIcon />} title="No sections match" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Section</Th>
                <Th>Page</Th>
                <Th>Accepts</Th>
                <Th>Fills</Th>
                <Th className="text-right">Max</Th>
                <Th className="text-right">Placed</Th>
                <Th>Visible</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {sections.data.map((s) => (
                <tr key={s.id} className="hover:bg-paper/60">
                  <Td className="min-w-[220px]">
                    <Link href={`/admin/sections/${s.id}`} className="font-medium hover:text-brand">
                      {s.name}
                    </Link>
                    {!s.isCore && (
                      <Badge tone="brand" className="ml-2">
                        Custom
                      </Badge>
                    )}
                    <span className="block text-[12px] text-muted">{s.layout}</span>
                  </Td>
                  <Td>
                    <Bn>{s.page?.title}</Bn>
                  </Td>
                  <Td className="max-w-[240px]">
                    <span className="line-clamp-2 text-[12.5px] text-ink-2">{s.allowedTypes.map(label).join(", ")}</span>
                  </Td>
                  <Td>
                    <span title={SOURCE_HELP[s.source]}>{SOURCE_LABEL[s.source]}</span>
                  </Td>
                  <Td className="tnum text-right">{s.maxItems ?? "∞"}</Td>
                  <Td className="tnum text-right">{s.placementCount}</Td>
                  <Td>
                    <Switch checked={s.isVisible} disabled={!manage} onChange={(v) => patch(s, { isVisible: v }, v ? "Section shown" : "Section hidden")} />
                  </Td>
                  <Td>
                    <DropdownMenu
                      actions={[
                        { label: "Manage placements", icon: <ListTreeIcon />, href: `/admin/sections/${s.id}` },
                        { label: "Edit settings", icon: <PencilIcon />, hidden: !manage, onSelect: () => setEditing(s) },
                        { label: "Delete", icon: <Trash2Icon />, danger: true, hidden: !manage || s.isCore, onSelect: () => remove(s) },
                      ]}
                    />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
      {editing && editingPage && (
        <SectionEditor open onClose={() => setEditing(null)} onSaved={() => void sections.reload()} pageId={editing.pageId} routes={editingPage.routes} section={editing} />
      )}
    </div>
  );
}
