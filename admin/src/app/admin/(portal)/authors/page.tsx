"use client";

import { ExternalLinkIcon, PencilIcon, PenLineIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ImageField } from "@/components/media/media-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch, Textarea } from "@/components/ui/field";
import { Bn, DropdownMenu, EmptyState, ErrorState, PageHeader, Panel, SearchInput, Table, Td, Th } from "@/components/ui/kit";
import { Modal, useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { Author, MediaRef } from "@/types/cms";
import { initials } from "@/utils/format";

function AuthorDialog({ author, onClose, onSaved }: { author: Author | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: author?.name ?? "",
    slug: author?.slug ?? "",
    designation: author?.designation ?? "",
    column: author?.column ?? "",
    bio: author?.bio ?? "",
    isActive: author?.isActive ?? true,
  });
  const [avatar, setAvatar] = useState<MediaRef | null>(author?.avatar ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const save = async () => {
    if (!form.name.trim()) return setErrors({ name: "Name is required" });
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        ...(form.slug.trim() && { slug: form.slug.trim().toLowerCase() }),
        designation: form.designation.trim() || null,
        column: form.column.trim() || null,
        bio: form.bio.trim() || null,
        isActive: form.isActive,
        avatarId: avatar?.id ?? null,
      };
      if (author) await api.patch(`/cms/authors/${author.id}`, body);
      else await api.post("/cms/authors", body);
      toast.success(author ? "Author saved" : "Author added");
      onSaved();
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
      title={author ? `Edit ${author.name}` : "New author"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={save}>
            {author ? "Save author" : "Add author"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <ImageField value={avatar} onChange={setAvatar} aspect="aspect-square" label="Photo" />
        <div className="space-y-3">
          <Field label="Name" required error={errors.name}>{(id) => <Input id={id} bn value={form.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
          <Field label="Designation">{(id) => <Input id={id} bn value={form.designation} onChange={(e) => set({ designation: e.target.value })} />}</Field>
        </div>
        <Field label="Column name" className="sm:col-span-2" help="Authors with a column are columnists: they get an author page and appear under লেখকদের কলাম.">
          {(id) => <Input id={id} bn value={form.column} onChange={(e) => set({ column: e.target.value })} />}
        </Field>
        <Field label="Slug" className="sm:col-span-2" error={errors.slug} help={`Author page: /opinion/author/${form.slug || "…"}`}>
          {(id) => <Input id={id} value={form.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="Generated from the name" className="font-mono" />}
        </Field>
        <Field label="Bio" className="sm:col-span-2">{(id) => <Textarea id={id} bn rows={3} value={form.bio} onChange={(e) => set({ bio: e.target.value })} />}</Field>
        <div className="sm:col-span-2">
          <Switch checked={form.isActive} onChange={(v) => set({ isActive: v })} label="Active" description="Inactive authors can't be picked for new content." />
        </div>
      </div>
    </Modal>
  );
}

function Authors() {
  const params = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const manage = can("authors.manage");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Author | null | "new">(null);
  const list = useApi<Author[]>("/cms/authors", { search: search.trim() || undefined });

  useEffect(() => {
    const id = params.get("edit");
    const target = list.data?.find((a) => a.id === id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (target && manage) setEditing(target);
  }, [params, list.data, manage]);

  const remove = async (author: Author) => {
    const ok = await confirm({
      title: `Delete ${author.name}?`,
      message: author.contentCount ? `${author.contentCount} items keep “${author.name}” as a plain byline.` : "This author has no content.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/cms/authors/${author.id}`, { query: { force: author.contentCount > 0 || undefined } });
      toast.success("Author deleted");
      await list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Authors"
        description="Writer profiles for bylines. Columnists also get an author page on the site."
        actions={
          manage && (
            <Button variant="primary" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setEditing("new")}>
              New author
            </Button>
          )
        }
      />
      <Panel bodyClassName="p-0">
        <div className="border-b border-line-soft p-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or column" className="sm:w-72" />
        </div>
        {list.loading && !list.data ? (
          <LoadingBlock />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data?.length ? (
          <EmptyState icon={<PenLineIcon />} title="No authors yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Author</Th>
                <Th>Column</Th>
                <Th className="text-right">Content</Th>
                <Th>Status</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {list.data.map((a) => (
                <tr key={a.id} className="hover:bg-paper/60">
                  <Td>
                    <span className="flex items-center gap-3">
                      {a.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.avatar.url} alt="" className="h-9 w-9 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">{initials(a.name)}</span>
                      )}
                      <span>
                        <Bn className="block text-[15px] font-medium">{a.name}</Bn>
                        <Bn className="text-[13px] text-muted">{a.designation}</Bn>
                      </span>
                    </span>
                  </Td>
                  <Td>{a.column ? <Bn>{a.column}</Bn> : <span className="text-faint">None</span>}</Td>
                  <Td className="tnum text-right">
                    <Link href={`/admin/content?authorId=${a.id}`} className="hover:text-brand">
                      {a.contentCount}
                    </Link>
                  </Td>
                  <Td>{a.isActive ? <Badge tone="ok" dot>Active</Badge> : <Badge tone="outline">Inactive</Badge>}</Td>
                  <Td>
                    <DropdownMenu
                      actions={[
                        { label: "Edit", icon: <PencilIcon />, hidden: !manage, onSelect: () => setEditing(a) },
                        { label: "Author page", icon: <ExternalLinkIcon />, hidden: !a.href, onSelect: () => window.open(`${env.siteUrl}${a.href}`, "_blank") },
                        { label: "Delete", icon: <Trash2Icon />, danger: true, hidden: !manage, onSelect: () => remove(a) },
                      ]}
                    />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
      {editing && <AuthorDialog author={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => void list.reload()} />}
    </div>
  );
}

export default function AuthorsPage() {
  return (
    <Suspense>
      <Authors />
    </Suspense>
  );
}
