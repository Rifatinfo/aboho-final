"use client";

import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { PlacementManager, type SectionPlacement } from "@/components/structure/placement-manager";
import { SectionEditor, SOURCE_HELP } from "@/components/structure/section-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Bn, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import type { PageRoute, PageSection } from "@/types/cms";

type SectionDetail = PageSection & {
  page: { id: string; key: string; title: string; path: string; routes: PageRoute[] };
  placements: SectionPlacement[];
};

const decode = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};

export default function SectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { can } = useAuth();
  const all = useApi<SectionDetail>(`/cms/sections/${id}`);
  const [routeId, setRouteId] = useState("");
  const [editing, setEditing] = useState(false);
  const section = all.data;
  const routes = (section?.page.routes ?? []).filter((r) => r.isActive && (section!.routeKeys.length === 0 || section!.routeKeys.includes(r.key)));

  useEffect(() => {
    if (!section || routeId) return;
    const busiest = routes.find((r) => section.placements.some((p) => p.routeId === r.id)) ?? routes.find((r) => r.kind === "ROOT") ?? routes[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    if (busiest) setRouteId(busiest.id);
  }, [section, routes, routeId]);

  if (all.error) return <ErrorState message={all.error} onRetry={all.reload} />;
  if (!section) return <LoadingBlock rows={8} />;
  const route = routes.find((r) => r.id === routeId);
  const countFor = (r: PageRoute) => section.placements.filter((p) => p.routeId === r.id).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={section.name}
        description={
          <>
            Section of{" "}
            <Link className="text-brand hover:underline" href={`/admin/pages/${section.page.id}`}>
              <Bn>{section.page.title}</Bn>
            </Link>
            . {section.description}
          </>
        }
        actions={
          can("structure.manage") && (
            <Button icon={<PencilIcon className="h-4 w-4" />} onClick={() => setEditing(true)}>
              Edit settings
            </Button>
          )
        }
      >
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="outline">{section.layout}</Badge>
          <Badge tone="outline">{SOURCE_HELP[section.source]}</Badge>
          <Badge tone="outline">{section.maxItems ? `Up to ${section.maxItems} items` : "No item limit"}</Badge>
          {!section.isVisible && <Badge tone="warn">Hidden on the site</Badge>}
        </div>
      </PageHeader>

      <Panel
        title="Placements"
        description="Placements are per route: the same section can show different content on each tab or category page."
        actions={
          <Select aria-label="Route" value={routeId} onChange={(e) => setRouteId(e.target.value)} className="h-8 w-64 text-[13px]">
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.kind === "TOPIC" ? `Category: ${r.label}` : r.label} ({countFor(r)}) — {decode(r.path)}
              </option>
            ))}
          </Select>
        }
      >
        {route ? (
          <PlacementManager
            key={route.id}
            sectionId={section.id}
            sectionKey={section.key}
            pageKey={section.page.key}
            route={route}
            placements={section.placements.filter((p) => p.routeId === route.id)}
            allowedTypes={section.allowedTypes}
            maxItems={section.maxItems}
            onChanged={all.reload}
          />
        ) : (
          <p className="text-[13px] text-muted">This section isn&apos;t shown on any active route.</p>
        )}
      </Panel>
      <SectionEditor open={editing} onClose={() => setEditing(false)} onSaved={() => void all.reload()} pageId={section.pageId} routes={section.page.routes} section={section} />
    </div>
  );
}
