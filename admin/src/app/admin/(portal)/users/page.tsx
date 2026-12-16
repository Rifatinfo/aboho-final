"use client";

import { CheckIcon, CopyIcon, KeyRoundIcon, PlusIcon, Trash2Icon, UserCheckIcon, UserXIcon, UsersIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput, Select } from "@/components/ui/field";
import { DropdownMenu, EmptyState, ErrorState, PageHeader, Pagination, Panel, SearchInput, Table, Td, Th } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { Role, User } from "@/types/user";
import { formatDateTime, initials, timeAgo } from "@/utils/format";
import { passwordProblems } from "@/utils/password";

type StaffRow = User & { roleLabel: string; lastLoginAt: string | null };

const ROLES: { value: Role; label: string; help: string }[] = [
  { value: "ADMIN", label: "Admin", help: "Everything, including users, roles and settings." },
  { value: "EDITOR", label: "Editor", help: "Writes, places and publishes content; manages media, menus and SEO." },
  { value: "CONTENT_MANAGER", label: "Content Manager", help: "Writes drafts and places them; an editor publishes." },
];

function ResetLink({ link, onClose }: { link: { url: string; expiresAt: string } | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  if (!link) return null;
  return (
    <Modal open onClose={onClose} size="sm" title="Password link" description={`Works once, until ${formatDateTime(link.expiresAt)}. Send it to the person directly.`} footer={<Button onClick={onClose}>Done</Button>}>
      <div className="flex gap-2">
        <Input readOnly value={link.url} onFocus={(e) => e.target.select()} className="font-mono text-[12px]" aria-label="Reset link" />
        <Button
          icon={copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
          onClick={async () => {
            await navigator.clipboard.writeText(link.url);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </Modal>
  );
}

function CreateUser({ onClose, onCreated }: { onClose: () => void; onCreated: (link: { url: string; expiresAt: string } | null) => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", role: "EDITOR" as Role, password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Enter their name";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter a valid email address";
    const problem = form.password ? passwordProblems(form.password) : null;
    if (problem) next.password = problem;
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const { data } = await api.post<{ invite: { url: string; expiresAt: string } | null }>("/cms/users", {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        ...(form.password && { password: form.password }),
      });
      toast.success("Staff account created");
      onCreated(data.invite);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Add a staff member"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>
            Create account
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required error={errors.name}>{(id) => <Input id={id} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />}</Field>
          <Field label="Email" required error={errors.email}>{(id) => <Input id={id} type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />}</Field>
        </div>
        <Field label="Role">
          {() => (
            <div className="space-y-2">
              {ROLES.map((r) => (
                <label key={r.value} className="flex cursor-pointer items-start gap-3 rounded-md border border-line p-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
                  <input type="radio" name="role" checked={form.role === r.value} onChange={() => setForm((f) => ({ ...f, role: r.value }))} className="mt-1 accent-[var(--brand)]" />
                  <span>
                    <span className="block text-sm font-medium">{r.label}</span>
                    <span className="text-[12.5px] text-muted">{r.help}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </Field>
        <Field label="Password" error={errors.password} help="Leave empty to get a link they use to set their own password.">
          {(id) => <PasswordInput id={id} autoComplete="new-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />}
        </Field>
      </div>
    </Modal>
  );
}

function Users() {
  const params = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const { user: me } = useAuth();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [role, setRole] = useState("");
  const [scope, setScope] = useState("staff");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const q = useDebounced(search);
  const list = useApi<StaffRow[], { counts?: Record<string, number> }>("/cms/users", { page, limit: 20, search: q || undefined, role: role || undefined, scope });

  const update = async (u: StaffRow, body: Record<string, unknown>, message: string) => {
    try {
      await api.patch(`/cms/users/${u.id}`, body);
      toast.success(message);
      await list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        description="Staff who can sign in to this portal, and site visitors' accounts."
        actions={
          <Button variant="primary" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setCreating(true)}>
            Add staff member
          </Button>
        }
      />
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 sm:flex-row">
          <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search name or email" className="sm:w-72" />
          <Select aria-label="Role" value={role} onChange={(e) => (setRole(e.target.value), setPage(1))} className="sm:w-48">
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label} ({list.extra.counts?.[r.value] ?? 0})
              </option>
            ))}
            <option value="USER">Site users ({list.extra.counts?.USER ?? 0})</option>
          </Select>
          <Select aria-label="Show" value={scope} onChange={(e) => (setScope(e.target.value), setPage(1))} className="sm:w-40">
            <option value="staff">Staff only</option>
            <option value="all">Everyone</option>
          </Select>
        </div>
        {list.loading && !list.data ? (
          <LoadingBlock rows={6} />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data?.length ? (
          <EmptyState icon={<UsersIcon />} title="No users match" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Person</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Last sign-in</Th>
                <Th>Joined</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {list.data.map((u) => {
                const self = u.id === me?.id;
                return (
                  <tr key={u.id} className="hover:bg-paper/60">
                    <Td>
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">{initials(u.name)}</span>
                        <span>
                          <span className="block font-medium">
                            {u.name} {self && <span className="text-[12px] font-normal text-muted">(you)</span>}
                          </span>
                          <span className="text-[12.5px] text-muted">{u.email}</span>
                        </span>
                      </span>
                    </Td>
                    <Td>
                      <Select aria-label={`Role of ${u.name}`} value={u.role} disabled={self} onChange={(e) => update(u, { role: e.target.value }, "Role changed")} className="h-8 w-44 text-[13px]">
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                        <option value="USER">Site user (no portal access)</option>
                      </Select>
                    </Td>
                    <Td>{u.isActive ? <Badge tone="ok" dot>Active</Badge> : <Badge tone="danger" dot>Deactivated</Badge>}</Td>
                    <Td className="text-muted">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : "Never"}</Td>
                    <Td className="text-muted">{timeAgo(u.createdAt)}</Td>
                    <Td>
                      <DropdownMenu
                        actions={[
                          {
                            label: "Create password link",
                            icon: <KeyRoundIcon />,
                            hidden: !u.isActive,
                            onSelect: async () => {
                              try {
                                const { data } = await api.post<{ url: string; expiresAt: string }>(`/cms/users/${u.id}/reset-link`);
                                setLink(data);
                              } catch (error) {
                                toast.error(getErrorMessage(error));
                              }
                            },
                          },
                          { label: "Deactivate", icon: <UserXIcon />, hidden: self || !u.isActive, onSelect: () => update(u, { isActive: false }, "Account deactivated") },
                          { label: "Activate", icon: <UserCheckIcon />, hidden: self || u.isActive, onSelect: () => update(u, { isActive: true }, "Account activated") },
                          {
                            label: "Delete",
                            icon: <Trash2Icon />,
                            danger: true,
                            hidden: self,
                            onSelect: async () => {
                              if (!(await confirm({ title: `Delete ${u.name}?`, message: "Their content stays; the activity log keeps their name.", confirmLabel: "Delete" }))) return;
                              try {
                                await api.delete(`/cms/users/${u.id}`);
                                toast.success("User deleted");
                                await list.reload();
                              } catch (error) {
                                toast.error(getErrorMessage(error));
                              }
                            },
                          },
                        ]}
                      />
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination meta={list.meta} onPage={setPage} />
      </Panel>
      {creating && <CreateUser onClose={() => setCreating(false)} onCreated={(invite) => (setLink(invite), void list.reload())} />}
      <ResetLink link={link} onClose={() => setLink(null)} />
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense>
      <Users />
    </Suspense>
  );
}
