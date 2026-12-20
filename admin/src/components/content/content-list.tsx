"use client";

import { BadgeCheckIcon, ArchiveIcon, CopyIcon, ExternalLinkIcon, EyeOffIcon, FileTextIcon, PencilIcon, PlusIcon, SendIcon, StarIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Checkbox, Select } from "@/components/ui/field";
import { Bn, Combobox, DropdownMenu, EmptyState, ErrorState, PageHeader, Pagination, Panel, SearchInput, Table, Tabs, Td, Th } from "@/components/ui/kit";
import { useConfirm } from "@/components/ui/modal";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { Author, Category, ContentStatus, ContentSummary, ContentTypeDef } from "@/types/cms";
import { formatDateTime, timeAgo } from "@/utils/format";

const STATUS_TABS: { key: string; label: string; href: string; status?: ContentStatus }[] = [
  { key: "ALL", label: "All", href: "/admin/content" },
  { key: "DRAFT", label: "Drafts", href: "/admin/content/drafts", status: "DRAFT" },
  { key: "SCHEDULED", label: "Scheduled", href: "/admin/content/scheduled", status: "SCHEDULED" },
  { key: "PUBLISHED", label: "Published", href: "/admin/content/published", status: "PUBLISHED" },
  { key: "ARCHIVED", label: "Archived", href: "/admin/content/archived", status: "ARCHIVED" },
];

const TITLES: Record<string, { title: string; description: string }> = {
  ALL: { title: "Content", description: "Everything on the site, from drafts to archived items." },
  DRAFT: { title: "Drafts", description: "Work in progress. Drafts never appear on the site." },
  SCHEDULED: { title: "Scheduled", description: "Content that publishes itself at the set time." },
  PUBLISHED: { title: "Published", description: "Live on the site right now." },
  ARCHIVED: { title: "Archived", description: "Taken off the site but kept for reference." },
};

function List({ status }: { status?: ContentStatus }) {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [type, setType] = useState(params.get("type") ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(params.get("categoryId"));
  const [authorId, setAuthorId] = useState<string | null>(null);
  const [sort, setSort] = useState("updatedAt:desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const q = useDebounced(search);
  const [sortBy, sortOrder] = sort.split(":");

  const list = useApi<ContentSummary[], { counts?: Record<string, number> }>("/cms/content", {
    page,
    limit: 20,
    status,
    search: q || undefined,
    type: type || undefined,
    categoryId: categoryId ?? undefined,
    authorId: authorId ?? undefined,
    sectionId: params.get("sectionId") ?? undefined,
    sortBy,
    sortOrder,
  });
  const types = useApi<ContentTypeDef[]>("/cms/content/types");
  const categories = useApi<Category[]>("/cms/categories");
  const authors = useApi<Author[]>("/cms/authors");
  const counts = list.extra.counts ?? {};
  const key = status ?? "ALL";

  const categoryOptions = useMemo(() => {
    const all = categories.data ?? [];
    const out: { value: string; label: string; depth: number }[] = [];
    const walk = (parentId: string | null, depth: number) =>
      all
        .filter((c) => c.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .forEach((c) => {
          out.push({ value: c.id, label: c.name, depth });
          walk(c.id, depth + 1);
        });
    walk(null, 0);
    return out;
  }, [categories.data]);

  const items = list.data ?? [];
  const allSelected = items.length > 0 && items.every((i) => selected.includes(i.id));

  const run = async (ids: string[], action: string, label: string) => {
    try {
      const { data, message } = await api.post<{ done: string[]; failed: { id: string; reason: string }[] }>("/cms/content/bulk", { ids, action });
      if (data.failed.length) toast.error(message, data.failed.slice(0, 2).map((f) => f.reason).join(" · "));
      else toast.success(label, message);
      setSelected([]);
      await list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (ids: string[]) => {
    const ok = await confirm({
      title: ids.length === 1 ? "Delete this content?" : `Delete ${ids.length} items?`,
      message: "They are removed from the site and from every section. This cannot be undone.",
      confirmLabel: "Delete",
    });
    if (ok) await run(ids, "delete", "Deleted");
  };

  const filtersActive = Boolean(q || type || categoryId || authorId);

  return (
    <div>
      <PageHeader
        title={TITLES[key]!.title}
        description={TITLES[key]!.description}
        actions={
          can("content.create") && (
            <LinkButton href="/admin/content/create" variant="primary" icon={<PlusIcon className="h-4 w-4" />}>
              Create content
            </LinkButton>
          )
        }
      />
      <Tabs items={STATUS_TABS.map((t) => ({ key: t.key, label: t.label, href: t.href, count: counts[t.key] }))} active={key} className="mb-4" />

      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search titles, slugs, summaries or tags"
            className="lg:w-80"
          />
          <Select
            aria-label="Content type"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            className="lg:w-48"
          >
            <option value="">All types</option>
            {(types.data ?? []).map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </Select>
          <div className="lg:w-52">
            <Combobox
              bn
              clearable
              placeholder="All categories"
              value={categoryId}
              onChange={(v) => {
                setCategoryId(v);
                setPage(1);
              }}
              options={categoryOptions}
            />
          </div>
          <div className="lg:w-48">
            <Combobox
              bn
              clearable
              placeholder="All authors"
              value={authorId}
              onChange={(v) => {
                setAuthorId(v);
                setPage(1);
              }}
              options={(authors.data ?? []).map((a) => ({ value: a.id, label: a.name }))}
            />
          </div>
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="lg:ml-auto lg:w-48">
            <option value="updatedAt:desc">Recently updated</option>
            <option value="publishedAt:desc">Newest published</option>
            <option value="createdAt:desc">Newest created</option>
            <option value="views:desc">Most viewed</option>
            <option value="title:asc">Title A–Z</option>
          </Select>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-brand-soft/50 px-4 py-2 text-[13px]">
            <span className="font-medium">{selected.length} selected</span>
            {can("content.publish") && (
              <>
                <Button size="sm" onClick={() => run(selected, "publish", "Published")}>
                  Publish
                </Button>
                <Button size="sm" onClick={() => run(selected, "unpublish", "Moved to drafts")}>
                  Unpublish
                </Button>
                <Button size="sm" onClick={() => run(selected, "archive", "Archived")}>
                  Archive
                </Button>
              </>
            )}
            {can("content.edit") && (
              <Button size="sm" onClick={() => run(selected, "feature", "Featured")}>
                Feature
              </Button>
            )}
            {can("content.delete") && (
              <Button size="sm" variant="danger" onClick={() => remove(selected)}>
                Delete
              </Button>
            )}
            <button type="button" className="ml-auto text-muted hover:text-ink" onClick={() => setSelected([])}>
              Clear selection
            </button>
          </div>
        )}

        {list.loading && !list.data ? (
          <LoadingBlock rows={8} />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FileTextIcon />}
            title={filtersActive ? "Nothing matches these filters" : status ? `No ${TITLES[key]!.title.toLowerCase()} right now` : "No content yet"}
            description={filtersActive ? "Clear a filter or try another search." : "Create content and choose where on the site it appears."}
            action={
              filtersActive ? (
                <Button
                  onClick={() => {
                    setSearch("");
                    setType("");
                    setCategoryId(null);
                    setAuthorId(null);
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                can("content.create") && (
                  <LinkButton href="/admin/content/create" variant="primary">
                    Create content
                  </LinkButton>
                )
              )
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-10">
                  <Checkbox aria-label="Select all" checked={allSelected} onChange={(v) => setSelected(v ? items.map((i) => i.id) : [])} />
                </Th>
                <Th>Title</Th>
                <Th>Type</Th>
                <Th>Category</Th>
                <Th>Status</Th>
                <Th className="text-right">Placed</Th>
                <Th className="text-right">Views</Th>
                <Th>Updated</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const live = item.status === "PUBLISHED";
                return (
                  <tr key={item.id} className="group hover:bg-paper/60">
                    <Td>
                      <Checkbox aria-label={`Select ${item.title}`} checked={selected.includes(item.id)} onChange={(v) => setSelected((s) => (v ? [...s, item.id] : s.filter((x) => x !== item.id)))} />
                    </Td>
                    <Td className="min-w-[280px]">
                      <Link href={`/admin/content/edit/${item.id}`} className="flex items-center gap-3">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image.url} alt="" className="h-10 w-14 shrink-0 rounded object-cover" loading="lazy" />
                        ) : (
                          <span className="h-10 w-14 shrink-0 rounded bg-line-soft" />
                        )}
                        <span className="min-w-0">
                          <Bn className="line-clamp-2 text-[14.5px] font-medium leading-snug text-ink group-hover:text-brand">{item.title}</Bn>
                          <span className="block truncate text-[12px] text-muted">
                            {item.author?.name ?? item.authorName ?? "No byline"}
                            {item.isFeatured && (
                              <span className="ml-2 inline-flex items-center gap-0.5 text-warn">
                                <StarIcon className="h-3 w-3" /> Featured
                              </span>
                            )}
                            {item.editorialStatus === "APPROVED" && (
                              <span className="ml-2 inline-flex items-center gap-0.5 text-ok" title={item.writer ? `Written by ${item.writer.name}, approved in review` : "Approved in review"}>
                                <BadgeCheckIcon className="h-3 w-3" /> Approved by editor{item.writer ? ` · ${item.writer.name}` : ""}
                              </span>
                            )}
                          </span>
                        </span>
                      </Link>
                    </Td>
                    <Td>
                      <span className="block whitespace-nowrap">{item.typeLabel}</span>
                      {item.subtypeLabel && <Bn className="text-[12.5px] text-muted">{item.subtypeLabel}</Bn>}
                    </Td>
                    <Td>
                      {item.category ? <Bn className="whitespace-nowrap">{item.category.name}{item.subcategory ? ` › ${item.subcategory.name}` : ""}</Bn> : <span className="text-faint">None</span>}
                    </Td>
                    <Td>
                      <StatusBadge status={item.status} />
                      {item.status === "SCHEDULED" && item.scheduledAt && <span className="mt-0.5 block whitespace-nowrap text-[12px] text-warn">{formatDateTime(item.scheduledAt)}</span>}
                    </Td>
                    <Td className="tnum text-right">{item.placementCount ? <Badge tone="brand">{item.placementCount}</Badge> : <span className="text-faint">0</span>}</Td>
                    <Td className="tnum text-right text-muted">{item.views.toLocaleString()}</Td>
                    <Td className="whitespace-nowrap text-muted" >
                      <span title={formatDateTime(item.updatedAt)}>{timeAgo(item.updatedAt)}</span>
                      <span className="block text-[12px]">{item.updatedBy?.name ?? ""}</span>
                    </Td>
                    <Td>
                      <DropdownMenu
                        actions={[
                          { label: "Edit", icon: <PencilIcon />, href: `/admin/content/edit/${item.id}` },
                          { label: "View on site", icon: <ExternalLinkIcon />, hidden: !live || !item.href, onSelect: () => window.open(`${env.siteUrl}${item.href}`, "_blank") },
                          { label: "Publish", icon: <SendIcon />, hidden: live || !can("content.publish") || item.status === "ARCHIVED", onSelect: () => run([item.id], "publish", "Published") },
                          { label: "Unpublish", icon: <EyeOffIcon />, hidden: !live || !can("content.publish"), onSelect: () => run([item.id], "unpublish", "Moved to drafts") },
                          {
                            label: "Duplicate",
                            icon: <CopyIcon />,
                            hidden: !can("content.create"),
                            onSelect: async () => {
                              try {
                                const { data } = await api.post<{ id: string }>(`/cms/content/${item.id}/duplicate`);
                                toast.success("Copy created as a draft");
                                router.push(`/admin/content/edit/${data.id}`);
                              } catch (error) {
                                toast.error(getErrorMessage(error));
                              }
                            },
                          },
                          { label: "Archive", icon: <ArchiveIcon />, hidden: item.status === "ARCHIVED" || !can("content.publish"), onSelect: () => run([item.id], "archive", "Archived") },
                          { label: "Delete", icon: <Trash2Icon />, danger: true, hidden: !can("content.delete"), onSelect: () => remove([item.id]) },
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
    </div>
  );
}

export function ContentList({ status }: { status?: ContentStatus }) {
  return (
    <Suspense>
      <List status={status} />
    </Suspense>
  );
}
