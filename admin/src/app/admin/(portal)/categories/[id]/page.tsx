"use client";

import { ExternalLinkIcon, FolderPlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { CategoryForm, DeleteCategoryDialog } from "@/components/structure/category-form";
import { CategoryTable } from "@/components/structure/category-table";
import { Button, LinkButton } from "@/components/ui/button";
import { Bn, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { env } from "@/lib/env";
import type { Category } from "@/types/cms";

export default function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { can } = useAuth();
  const all = useApi<Category[]>("/cms/categories");
  const [deleting, setDeleting] = useState(false);
  const [version, setVersion] = useState(0);

  if (all.error) return <ErrorState message={all.error} onRetry={all.reload} />;
  if (!all.data) return <LoadingBlock />;
  const list = all.data;
  const category = list.find((c) => c.id === id);
  if (!category) return <ErrorState message="This category no longer exists." />;
  const parent = list.find((c) => c.id === category.parentId);

  // Everything under this category; its direct children become the tree's roots.
  const descendants: Category[] = [];
  const walk = (pid: string) =>
    list
      .filter((c) => c.parentId === pid)
      .forEach((c) => {
        descendants.push(c.parentId === id ? { ...c, parentId: null } : c);
        walk(c.id);
      });
  walk(id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={<Bn className="text-[24px] font-bold">{category.name}</Bn>}
        description={
          <>
            {parent ? (
              <>
                Subcategory of{" "}
                <Link className="text-brand hover:underline" href={`/admin/categories/${parent.id}`}>
                  <Bn>{parent.name}</Bn>
                </Link>
                .{" "}
              </>
            ) : (
              "Main category. "
            )}
            <Link className="text-brand hover:underline" href={`/admin/content?categoryId=${id}`}>
              {category.contentCount} content items
            </Link>
          </>
        }
        actions={
          <>
            <a
              href={`${env.siteUrl}/news?topic=${encodeURIComponent(category.slug)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-brand hover:bg-brand-soft"
            >
              <ExternalLinkIcon className="h-4 w-4" /> View on site
            </a>
            {can("structure.manage") && (
              <Button variant="ghost" icon={<Trash2Icon className="h-4 w-4" />} onClick={() => setDeleting(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />
      <CategoryForm
        key={`${category.id}-${version}`}
        categoryId={category.id}
        categories={list}
        initial={{
          name: category.name,
          slug: category.slug,
          description: category.description ?? "",
          parentId: category.parentId,
          isActive: category.isActive,
          showInMenu: category.showInMenu,
          seo: category.seo ?? {},
        }}
        submitLabel="Save changes"
        onSaved={async () => {
          await all.reload();
          setVersion((v) => v + 1);
        }}
      />
      <Panel
        title="Subcategories"
        description={`Only these can be picked as the subcategory of content in ${category.name}.`}
        actions={
          can("structure.manage") && (
            <LinkButton size="sm" href={`/admin/categories/create?parentId=${id}`} icon={<FolderPlusIcon className="h-4 w-4" />}>
              Add subcategory
            </LinkButton>
          )
        }
        bodyClassName="p-0"
      >
        <CategoryTable categories={descendants} onChange={all.reload} mode="tree" />
      </Panel>
      {deleting && (
        <DeleteCategoryDialog
          category={{ ...category, childCount: list.filter((c) => c.parentId === id).length }}
          categories={list}
          onClose={() => setDeleting(false)}
          onDeleted={() => router.replace("/admin/categories")}
        />
      )}
    </div>
  );
}
