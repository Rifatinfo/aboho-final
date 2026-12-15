"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { categoryTreeOptions } from "@/components/structure/category-form";
import { CategoryTable } from "@/components/structure/category-table";
import { LinkButton } from "@/components/ui/button";
import { Combobox, ErrorState, PageHeader, Panel, SearchInput } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import type { Category } from "@/types/cms";

export default function SubcategoriesPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState("");
  const [parent, setParent] = useState<string | null>(null);
  const { data, error, loading, reload } = useApi<Category[]>("/cms/categories");
  const all = data ?? [];
  const isUnder = (c: Category, ancestor: string): boolean => {
    const p = all.find((x) => x.id === c.parentId);
    return Boolean(p) && (p!.id === ancestor || isUnder(p!, ancestor));
  };
  const q = search.trim().toLowerCase();
  const filtered = all.filter((c) => !c.parentId || ((!parent || isUnder(c, parent)) && (!q || c.name.toLowerCase().includes(q))));

  return (
    <div>
      <PageHeader
        title="Subcategories"
        description="Subcategories sit under one main category and can nest. Content in a subcategory also shows on its main category's topic page."
        actions={
          can("structure.manage") && (
            <LinkButton href={parent ? `/admin/categories/create?parentId=${parent}` : "/admin/categories/create?sub=1"} variant="primary" icon={<PlusIcon className="h-4 w-4" />}>
              New subcategory
            </LinkButton>
          )
        }
      />
      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-line-soft p-3 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search subcategories" className="sm:w-80" />
          <div className="sm:w-64">
            <Combobox bn clearable value={parent} onChange={setParent} placeholder="Under any category" options={categoryTreeOptions(all).filter((o) => o.depth === 0)} />
          </div>
        </div>
        {loading && !data ? <LoadingBlock /> : error ? <ErrorState message={error} onRetry={reload} /> : <CategoryTable categories={filtered} onChange={reload} mode="subcategories" />}
      </Panel>
    </div>
  );
}
