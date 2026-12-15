"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { CategoryTable } from "@/components/structure/category-table";
import { LinkButton } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ErrorState, PageHeader, Panel, SearchInput } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import type { Category } from "@/types/cms";

export default function CategoriesPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const { data, error, loading, reload } = useApi<Category[]>("/cms/categories");
  const all = data ?? [];
  const roots = all.filter((c) => !c.parentId).length;
  const q = search.trim().toLowerCase();
  // A match keeps its ancestors so the tree stays readable.
  const matches = (cat: Category): boolean =>
    cat.name.toLowerCase().includes(q) || cat.slug.toLowerCase().includes(q) || all.some((child) => child.parentId === cat.id && matches(child));
  const filtered = all.filter((c) => (status === "all" || c.isActive === (status === "active")) && (!q || matches(c)));

  return (
    <div>
      <PageHeader
        title="Categories"
        description={`The site's ${roots} main categories (বিষয়) and their subcategories. Each has its own topic route on the site.`}
        actions={
          can("structure.manage") && (
            <LinkButton href="/admin/categories/create" variant="primary" icon={<PlusIcon className="h-4 w-4" />}>
              New category
            </LinkButton>
          )
        }
      />
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search categories" className="sm:w-80" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-44">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
        {loading && !data ? <LoadingBlock rows={10} /> : error ? <ErrorState message={error} onRetry={reload} /> : <CategoryTable categories={filtered} onChange={reload} mode="tree" />}
      </Panel>
    </div>
  );
}
