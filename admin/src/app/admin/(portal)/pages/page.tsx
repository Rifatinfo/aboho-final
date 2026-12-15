"use client";

import { ExternalLinkIcon, EyeOffIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Bn, ErrorState, PageHeader, Panel, Table, Td, Th } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useApi } from "@/hooks/use-api";
import { env } from "@/lib/env";
import type { SitePage } from "@/types/cms";
import { timeAgo } from "@/utils/format";

export default function PagesPage() {
  const { data, error, loading, reload } = useApi<SitePage[]>("/cms/pages");
  return (
    <div>
      <PageHeader
        title="Pages"
        description="The website's pages. Each page has routes (its URL and tabs) and sections (the blocks it renders). Pages come from the site's code, so new ones need a developer; everything inside them is managed here."
      />
      <Panel bodyClassName="p-0">
        {loading && !data ? (
          <LoadingBlock rows={7} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Page</Th>
                <Th>Path</Th>
                <Th className="text-right">Routes</Th>
                <Th className="text-right">Sections</Th>
                <Th className="text-right">Placements</Th>
                <Th>Status</Th>
                <Th>Updated</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((page) => (
                <tr key={page.id} className="hover:bg-paper/60">
                  <Td>
                    <Link href={`/admin/pages/${page.id}`} className="hover:text-brand">
                      <Bn className="text-[15px] font-semibold">{page.title}</Bn>
                    </Link>
                    {page.description && <p className="line-clamp-1 max-w-md text-[12.5px] text-muted">{page.description}</p>}
                  </Td>
                  <Td className="font-mono text-[12.5px] text-muted">{page.path}</Td>
                  <Td className="tnum text-right">{page.routeCount}</Td>
                  <Td className="tnum text-right">{page.sectionCount}</Td>
                  <Td className="tnum text-right">{page.placementCount}</Td>
                  <Td>
                    {page.isVisible ? (
                      <Badge tone="ok" dot>
                        Visible
                      </Badge>
                    ) : (
                      <Badge tone="warn">
                        <EyeOffIcon className="h-3 w-3" /> Hidden
                      </Badge>
                    )}
                  </Td>
                  <Td className="text-muted">{page.updatedAt ? timeAgo(page.updatedAt) : ""}</Td>
                  <Td>
                    <a href={`${env.siteUrl}${page.path}`} target="_blank" rel="noreferrer" aria-label={`Open ${page.title} on the site`} className="text-muted hover:text-brand">
                      <ExternalLinkIcon className="h-4 w-4" />
                    </a>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
