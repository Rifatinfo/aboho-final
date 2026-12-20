"use client";

import { use, useMemo } from "react";
import { WorkspaceEditor, type CategoryOption } from "@/components/editorial/workspace-editor";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import type { WriterMeta } from "@/types/editorial";

export default function WriterEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const meta = useApi<WriterMeta>("/writer/meta");
  const categories = useMemo<CategoryOption[]>(() => {
    const out: CategoryOption[] = [];
    for (const root of meta.data?.categories ?? []) {
      out.push({ id: root.id, name: root.name, parentId: null });
      for (const child of root.children) {
        out.push({ id: child.id, name: child.name, parentId: root.id });
        for (const grand of child.children) out.push({ id: grand.id, name: grand.name, parentId: child.id });
      }
    }
    return out;
  }, [meta.data]);
  if (!meta.data) return <LoadingBlock rows={8} />;
  return <WorkspaceEditor key={id} id={id} role="writer" categories={categories} backHref="/writer/content" />;
}
