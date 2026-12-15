"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Bn, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import type { Category, StructureTree } from "@/types/cms";
import { cn } from "@/utils/cn";

const decode = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};

function CategoryNode({ category, all, depth }: { category: Category; all: Category[]; depth: number }) {
  const children = all.filter((c) => c.parentId === category.id).sort((a, b) => a.order - b.order);
  return (
    <li>
      <Link href={`/admin/categories/${category.id}`} className="flex items-center justify-between gap-2 rounded px-2 py-1 hover:bg-paper" style={{ paddingLeft: 8 + depth * 18 }}>
        <Bn className={cn("text-[14px]", !category.isActive && "text-faint line-through")}>{category.name}</Bn>
        <span className="tnum text-[12px] text-muted">{category.contentCount}</span>
      </Link>
      {children.length > 0 && (
        <ul>
          {children.map((c) => (
            <CategoryNode key={c.id} category={c} all={all} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** The whole site at a glance: pages → routes → sections, and the category tree. */
export default function SiteMapPage() {
  const { data, error, reload } = useApi<StructureTree>("/cms/structure");
  const [openPage, setOpenPage] = useState<string | null>(null);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingBlock rows={10} />;
  const roots = data.categories.filter((c) => !c.parentId).sort((a, b) => a.order - b.order);

  return (
    <div>
      <PageHeader title="Site map" description="How the website is put together: every page, the URLs it answers on, and the sections it renders." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel title="Pages, routes and sections" bodyClassName="p-0">
          <ul className="divide-y divide-line-soft">
            {data.pages.map((page) => {
              const open = openPage === page.id;
              const tabs = page.routes.filter((r) => r.kind !== "TOPIC");
              const topics = page.routes.filter((r) => r.kind === "TOPIC");
              return (
                <li key={page.id}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenPage(open ? null : page.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-paper/60">
                    <ChevronRightIcon className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-90")} />
                    <Bn className="text-[16px] font-semibold">{page.title}</Bn>
                    <span className="font-mono text-[12px] text-muted">{page.path}</span>
                    {!page.isVisible && <Badge tone="warn">Hidden</Badge>}
                    <span className="ml-auto text-[12px] text-muted">
                      {page.routes.length} routes · {page.sections.length} sections
                    </span>
                  </button>
                  {open && (
                    <div className="grid gap-4 bg-paper/50 px-4 pb-4 pt-1 md:grid-cols-2">
                      <div>
                        <p className="mb-1.5 text-[12.5px] font-medium text-muted">Routes</p>
                        <ul className="space-y-1">
                          {tabs.map((r) => (
                            <li key={r.id} className="flex items-center justify-between gap-2 rounded bg-surface px-2.5 py-1.5 text-[13px]">
                              <Bn className={cn(!r.isActive && "text-faint line-through")}>{r.label}</Bn>
                              <span className="font-mono text-[11.5px] text-muted">{decode(r.path)}</span>
                            </li>
                          ))}
                          {topics.length > 0 && (
                            <li className="rounded bg-surface px-2.5 py-1.5 text-[13px]">
                              <Link href={`/admin/routes?pageId=${page.id}&kind=TOPIC`} className="text-brand hover:underline">
                                + {topics.length} category routes (/news?topic=…)
                              </Link>
                            </li>
                          )}
                        </ul>
                      </div>
                      <div>
                        <p className="mb-1.5 text-[12.5px] font-medium text-muted">Sections, top to bottom</p>
                        <ol className="space-y-1">
                          {page.sections.map((s) => (
                            <li key={s.id}>
                              <Link href={`/admin/sections/${s.id}`} className="flex items-center justify-between gap-2 rounded bg-surface px-2.5 py-1.5 text-[13px] hover:text-brand">
                                <span className={cn(!s.isVisible && "text-faint line-through")}>{s.name}</span>
                                <span className="tnum text-[11.5px] text-muted">{s.placementCount} placed</span>
                              </Link>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title={`Categories (${roots.length})`} description="Item counts include subcategories' content." bodyClassName="p-2">
          <ul>
            {roots.map((c) => (
              <CategoryNode key={c.id} category={c} all={data.categories} depth={0} />
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
