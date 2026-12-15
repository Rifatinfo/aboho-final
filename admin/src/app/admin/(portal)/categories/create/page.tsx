"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CategoryForm } from "@/components/structure/category-form";
import { ErrorState, PageHeader } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import type { Category } from "@/types/cms";

function Create() {
  const router = useRouter();
  const params = useSearchParams();
  const parentId = params.get("parentId");
  const { data, error, reload } = useApi<Category[]>("/cms/categories");
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingBlock />;
  const parent = data.find((c) => c.id === parentId);
  const sub = Boolean(parent) || params.get("sub") === "1";
  return (
    <div>
      <PageHeader
        title={sub ? "New subcategory" : "New category"}
        description={
          parent
            ? `It will sit under ${parent.name}.`
            : sub
              ? "Choose the main category it belongs to."
              : "A main category gets its own topic route on the site: /news?topic=<slug>."
        }
      />
      <CategoryForm
        initial={{ name: "", slug: "", description: "", parentId: parent?.id ?? null, isActive: true, showInMenu: !sub, seo: {} }}
        categories={data}
        submitLabel={sub ? "Create subcategory" : "Create category"}
        onSaved={(c) => router.replace(`/admin/categories/${c.parentId ?? c.id}`)}
      />
    </div>
  );
}

export default function CreateCategoryPage() {
  return (
    <Suspense>
      <Create />
    </Suspense>
  );
}
