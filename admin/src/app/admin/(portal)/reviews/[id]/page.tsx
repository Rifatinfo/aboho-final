"use client";

import { use, useMemo } from "react";
import { WorkspaceEditor, type CategoryOption } from "@/components/editorial/workspace-editor";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import type { StructureTree } from "@/types/cms";

export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const structure = useApi<StructureTree>("/cms/structure");
  const categories = useMemo<CategoryOption[]>(
    () => (structure.data?.categories ?? []).filter((c) => c.isActive).map((c) => ({ id: c.id, name: c.name, parentId: c.parentId })),
    [structure.data],
  );
  if (!structure.data) return <LoadingBlock rows={8} />;
  return <WorkspaceEditor key={id} id={id} role="editor" categories={categories} backHref="/admin/reviews" />;
}
