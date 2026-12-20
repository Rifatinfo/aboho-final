"use client";

import { LockIcon } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { ErrorState, PageHeader, Panel, Table, Td, Th } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";

interface RolesData {
  roles: { role: string; label: string; editable: boolean; userCount: number; permissions: string[] }[];
  catalog: { key: string; label: string; group: string }[];
}

const GROUP_LABEL: Record<string, string> = {
  dashboard: "Dashboard",
  content: "Content",
  structure: "Website structure",
  media: "Media",
  authors: "Authors",
  menus: "Menus",
  seo: "SEO",
  users: "Users",
  roles: "Roles",
  settings: "Settings",
  logs: "Activity logs",
  writers: "Writers",
  reviews: "Editorial reviews",
};

export default function RolesPage() {
  const toast = useToast();
  const { can, refresh } = useAuth();
  const { data, error, reload } = useApi<RolesData>("/cms/roles");
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const editable = can("roles.manage");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (data) setDraft(Object.fromEntries(data.roles.map((r) => [r.role, r.permissions])));
  }, [data]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingBlock rows={10} />;
  const groups = [...new Set(data.catalog.map((c) => c.group))];

  const save = async (role: string) => {
    setSaving(role);
    try {
      await api.put(`/cms/roles/${role}`, { permissions: draft[role] ?? [] });
      toast.success("Permissions saved", "They apply to everyone with the role right away.");
      await Promise.all([reload(), refresh()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <PageHeader title="Roles & permissions" description="What each staff role may do. Admins always have every permission. The API checks these on every request." />
      <Panel bodyClassName="p-0">
        <Table>
          <thead>
            <tr>
              <Th>Permission</Th>
              {data.roles.map((r) => (
                <Th key={r.role} className="text-center">
                  <span className="block text-[13px] font-semibold text-ink">{r.label}</span>
                  <span className="font-normal">{r.userCount} people</span>
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group}>
                <tr>
                  <Td colSpan={data.roles.length + 1} className="bg-paper/70 py-2 text-[12.5px] font-medium text-muted">
                    {GROUP_LABEL[group] ?? group}
                  </Td>
                </tr>
                {data.catalog
                  .filter((c) => c.group === group)
                  .map((perm) => (
                    <tr key={perm.key}>
                      <Td>
                        <span className="block">{perm.label}</span>
                        <span className="font-mono text-[11.5px] text-faint">{perm.key}</span>
                      </Td>
                      {data.roles.map((r) => (
                        <Td key={r.role} className="text-center">
                          {r.editable ? (
                            <Checkbox
                              aria-label={`${r.label}: ${perm.label}`}
                              checked={(draft[r.role] ?? []).includes(perm.key)}
                              onChange={(v) =>
                                editable &&
                                setDraft((d) => ({ ...d, [r.role]: v ? [...(d[r.role] ?? []), perm.key] : (d[r.role] ?? []).filter((p) => p !== perm.key) }))
                              }
                            />
                          ) : (
                            <LockIcon className="mx-auto h-3.5 w-3.5 text-ok" aria-label="Always allowed" />
                          )}
                        </Td>
                      ))}
                    </tr>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </Table>
        {editable && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-line-soft p-3">
            {data.roles
              .filter((r) => r.editable)
              .map((r) => (
                <Button key={r.role} variant="primary" loading={saving === r.role} onClick={() => save(r.role)}>
                  Save {r.label}
                </Button>
              ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
