"use client";

import { CopyIcon, KeyRoundIcon, PencilIcon, PowerIcon, RefreshCwIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { DropdownMenu, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Table, Td, Th } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { WriterAccount } from "@/types/editorial";
import { formatDateTime, initials, timeAgo } from "@/utils/format";
import { passwordProblems } from "@/utils/password";

/** A strong, readable password that meets the API rules. */
function generatePassword() {
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = lower + upper + digits;
  const pick = (set: string) => set[crypto.getRandomValues(new Uint32Array(1))[0]! % set.length]!;
  const chars = [pick(lower), pick(upper), pick(digits), ...Array.from({ length: 9 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0]! % (i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

interface Credentials {
  name: string;
  email: string;
  password: string;
}

function CredentialsCard({ creds }: { creds: Credentials }) {
  const toast = useToast();
  const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/admin/login` : "/admin/login";
  const text = `আবহ Writer studio\nSign in: ${loginUrl}\nEmail: ${creds.email}\nPassword: ${creds.password}`;
  return (
    <div className="rounded-lg border border-ok/30 bg-ok-soft/50 p-4">
      <p className="text-[13.5px] font-medium text-ink">Share these sign-in details with {creds.name}</p>
      <p className="mt-0.5 text-[12.5px] text-muted">The password is shown only now. They can change it from their profile.</p>
      <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-[12.5px] leading-relaxed text-ink-2">{text}</pre>
      <Button
        size="sm"
        className="mt-3"
        icon={<CopyIcon className="h-3.5 w-3.5" />}
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          toast.success("Sign-in details copied");
        }}
      >
        Copy details
      </Button>
    </div>
  );
}

function PasswordField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field label="Password" required error={error} help="At least 8 characters with upper- and lowercase letters and a number.">
      {(id, d) => (
        <div className="flex gap-2">
          <Input id={id} aria-describedby={d} value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" autoComplete="new-password" />
          <Button icon={<RefreshCwIcon className="h-4 w-4" />} onClick={() => onChange(generatePassword())}>
            Generate
          </Button>
        </div>
      )}
    </Field>
  );
}

export default function WritersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user?.role === "ADMIN";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const list = useApi<WriterAccount[], { editors: { id: string; name: string; role: string }[] | null }>("/cms/writers", { page, limit: 20, search: q || undefined });
  const editors = list.extra.editors ?? [];

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<WriterAccount | null>(null);
  const [resetting, setResetting] = useState<WriterAccount | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", editorId: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [creds, setCreds] = useState<Credentials | null>(null);

  const openCreate = () => {
    setForm({ name: "", email: "", password: generatePassword(), editorId: user?.id ?? "" });
    setErrors({});
    setCreds(null);
    setCreating(true);
  };

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Enter the writer’s name";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address";
    const pw = passwordProblems(form.password);
    if (pw) e.password = pw;
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api.post("/cms/writers", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(isAdmin && form.editorId && { editorId: form.editorId }),
      });
      setCreds({ name: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password });
      await list.reload();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      toast.error("Couldn’t create the account", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api.patch(`/cms/writers/${editing.id}`, {
        name: form.name.trim(),
        ...(isAdmin && form.editorId && form.editorId !== editing.editor?.id && { editorId: form.editorId }),
      });
      toast.success("Writer updated");
      setEditing(null);
      await list.reload();
    } catch (error) {
      toast.error("Couldn’t save", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const setPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!resetting) return;
    const pw = passwordProblems(form.password);
    if (pw) return setErrors({ password: pw });
    setBusy(true);
    try {
      await api.post(`/cms/writers/${resetting.id}/password`, { password: form.password });
      setCreds({ name: resetting.name, email: resetting.email, password: form.password });
    } catch (error) {
      toast.error("Couldn’t change the password", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (w: WriterAccount) => {
    if (w.isActive) {
      const ok = await confirm({
        title: `Deactivate ${w.name}?`,
        message: "They’re signed out and can’t sign in again until you reactivate the account. Their work stays.",
        confirmLabel: "Deactivate",
      });
      if (!ok) return;
    }
    try {
      await api.patch(`/cms/writers/${w.id}`, { isActive: !w.isActive });
      toast.success(w.isActive ? "Writer deactivated" : "Writer reactivated");
      await list.reload();
    } catch (error) {
      toast.error("Couldn’t update", getErrorMessage(error));
    }
  };

  return (
    <>
      <PageHeader
        title="Writers"
        description={isAdmin ? "Writer accounts and the editor each one works with." : "The writers on your team. They sign in to the writer studio and send their work to you."}
        actions={
          <Button variant="primary" icon={<UserPlusIcon className="h-4 w-4" />} onClick={openCreate}>
            Add writer
          </Button>
        }
      />
      <div className="rounded-lg border border-line bg-surface">
        <div className="border-b border-line-soft px-4 py-3">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name or email…" className="w-full sm:w-72" />
        </div>
        {list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data ? (
          <div className="p-4">
            <LoadingBlock rows={5} />
          </div>
        ) : list.data.length === 0 ? (
          <EmptyState
            icon={<UsersIcon />}
            title={q ? `No writers match “${q}”` : "No writers yet"}
            description={q ? undefined : "Add a writer and share their sign-in details. Their submissions come to your review queue."}
            action={q ? undefined : <Button variant="primary" onClick={openCreate}>Add writer</Button>}
          />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Writer</Th>
                  {isAdmin && <Th>Editor</Th>}
                  <Th>Status</Th>
                  <Th className="text-right">Drafts</Th>
                  <Th className="text-right">To review</Th>
                  <Th className="text-right">Approved</Th>
                  <Th className="text-right">Words</Th>
                  <Th>Last sign-in</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {list.data.map((w) => (
                  <tr key={w.id} className="hover:bg-paper/70">
                    <Td>
                      <span className="flex items-center gap-3">
                        {w.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={w.avatar.url} alt="" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-[11.5px] font-semibold text-brand">{initials(w.name)}</span>
                        )}
                        <span className="min-w-0">
                          <span className="block font-medium text-ink">{w.name}</span>
                          <span className="block text-[12.5px] text-muted">{w.email}</span>
                        </span>
                      </span>
                    </Td>
                    {isAdmin && <Td className="text-[13px] text-ink-2">{w.editor?.name ?? <span className="text-warn">None</span>}</Td>}
                    <Td>{w.isActive ? <Badge tone="ok" dot>Active</Badge> : <Badge tone="outline">Inactive</Badge>}</Td>
                    <Td className="tnum text-right">{w.stats?.WRITING ?? 0}</Td>
                    <Td className="tnum text-right">
                      {(w.stats?.SUBMITTED ?? 0) + (w.stats?.IN_REVIEW ?? 0) > 0 ? (
                        <Link href="/admin/reviews" className="font-medium text-brand hover:underline">
                          {(w.stats?.SUBMITTED ?? 0) + (w.stats?.IN_REVIEW ?? 0)}
                        </Link>
                      ) : (
                        0
                      )}
                    </Td>
                    <Td className="tnum text-right">{w.stats?.APPROVED ?? 0}</Td>
                    <Td className="tnum text-right text-muted">{(w.stats?.words ?? 0).toLocaleString()}</Td>
                    <Td className="whitespace-nowrap text-[13px] text-muted">{w.lastLoginAt ? <span title={formatDateTime(w.lastLoginAt)}>{timeAgo(w.lastLoginAt)}</span> : "Never"}</Td>
                    <Td className="text-right">
                      <DropdownMenu
                        actions={[
                          {
                            label: "Edit",
                            icon: <PencilIcon className="h-4 w-4" />,
                            onSelect: () => {
                              setForm({ name: w.name, email: w.email, password: "", editorId: w.editor?.id ?? "" });
                              setEditing(w);
                            },
                          },
                          {
                            label: "Set a new password",
                            icon: <KeyRoundIcon className="h-4 w-4" />,
                            onSelect: () => {
                              setForm((f) => ({ ...f, password: generatePassword() }));
                              setErrors({});
                              setCreds(null);
                              setResetting(w);
                            },
                          },
                          { label: w.isActive ? "Deactivate" : "Reactivate", icon: <PowerIcon className="h-4 w-4" />, danger: w.isActive, onSelect: () => toggleActive(w) },
                        ]}
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={list.meta} onPage={setPage} />
          </>
        )}
      </div>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title={creds ? "Writer account created" : "Add a writer"}
        footer={
          creds ? (
            <Button variant="primary" onClick={() => setCreating(false)}>
              Done
            </Button>
          ) : (
            <>
              <Button onClick={() => setCreating(false)}>Cancel</Button>
              <Button variant="primary" type="submit" form="create-writer" loading={busy}>
                Create account
              </Button>
            </>
          )
        }
      >
        {creds ? (
          <CredentialsCard creds={creds} />
        ) : (
          <form id="create-writer" onSubmit={create} noValidate className="space-y-4">
            <Field label="Name" required error={errors.name}>
              {(id) => <Input id={id} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} autoFocus />}
            </Field>
            <Field label="Email" required error={errors.email} help="They sign in with this address.">
              {(id, d) => <Input id={id} type="email" aria-describedby={d} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />}
            </Field>
            <PasswordField value={form.password} onChange={(password) => setForm((f) => ({ ...f, password }))} error={errors.password} />
            {isAdmin && (
              <Field label="Editor" help="Who reviews this writer’s work.">
                {(id) => (
                  <Select id={id} value={form.editorId} onChange={(e) => setForm((f) => ({ ...f, editorId: e.target.value }))}>
                    {editors.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.name}
                        {ed.id === user?.id ? " (you)" : ed.role === "ADMIN" ? " (admin)" : ""}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit ${editing?.name ?? "writer"}`}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="primary" type="submit" form="edit-writer" loading={busy}>
              Save
            </Button>
          </>
        }
      >
        <form id="edit-writer" onSubmit={saveEdit} className="space-y-4">
          <Field label="Name">{(id) => <Input id={id} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />}</Field>
          <Field label="Email" help="The sign-in email can’t be changed here.">
            {(id) => <Input id={id} value={form.email} disabled />}
          </Field>
          {isAdmin && (
            <Field label="Editor" help="Pieces waiting for review move to the new editor.">
              {(id) => (
                <Select id={id} value={form.editorId} onChange={(e) => setForm((f) => ({ ...f, editorId: e.target.value }))}>
                  {editors.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(resetting)}
        onClose={() => setResetting(null)}
        title={creds ? "Password changed" : `New password for ${resetting?.name ?? "writer"}`}
        description={creds ? undefined : "They’re signed out everywhere and use the new password from now on."}
        footer={
          creds ? (
            <Button variant="primary" onClick={() => setResetting(null)}>
              Done
            </Button>
          ) : (
            <>
              <Button onClick={() => setResetting(null)}>Cancel</Button>
              <Button variant="primary" type="submit" form="reset-writer" loading={busy}>
                Set password
              </Button>
            </>
          )
        }
      >
        {creds ? (
          <CredentialsCard creds={creds} />
        ) : (
          <form id="reset-writer" onSubmit={setPassword} noValidate>
            <PasswordField value={form.password} onChange={(password) => setForm((f) => ({ ...f, password }))} error={errors.password} />
          </form>
        )}
      </Modal>
    </>
  );
}
