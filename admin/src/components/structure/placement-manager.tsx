"use client";

import { ArrowDownIcon, ArrowUpIcon, EyeIcon, EyeOffIcon, PinIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bn, EmptyState, SearchInput } from "@/components/ui/kit";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useApi, useDebounced } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import type { ContentPlacementRecord, ContentSummary, ContentType, PageRoute } from "@/types/cms";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/format";

export interface SectionPlacement extends Omit<ContentPlacementRecord, "section"> {
  content: ContentSummary;
}

interface PublicCard {
  id: string;
  slug: string;
  title: string;
  kicker: string;
  image: { url: string } | null;
}

function AddContentDialog({ open, onClose, sectionId, route, allowedTypes, onAdded }: { open: boolean; onClose: () => void; sectionId: string; route: PageRoute; allowedTypes: ContentType[]; onAdded: () => void }) {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [busy, setBusy] = useState<string | null>(null);
  const list = useApi<ContentSummary[]>(open ? "/cms/content" : null, {
    search: q || undefined,
    status: "PUBLISHED",
    type: allowedTypes.length === 1 ? allowedTypes[0] : undefined,
    limit: 30,
    sortBy: "publishedAt",
  });
  const items = (list.data ?? []).filter((c) => allowedTypes.includes(c.type));
  const add = async (content: ContentSummary) => {
    setBusy(content.id);
    try {
      await api.post("/cms/content/placements", { contentId: content.id, sectionId, routeId: route.id, isPinned: true });
      toast.success("Added to the section");
      onAdded();
    } catch (error) {
      toast.error("It can't go here", getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Modal open={open} onClose={onClose} size="lg" title="Add content to this section" description="Only published content of the types this section shows is listed. Rules for the route still apply.">
      <SearchInput value={search} onChange={setSearch} placeholder="Search published content" />
      <ul className="mt-3 divide-y divide-line-soft rounded-md border border-line-soft">
        {items.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted">{list.loading ? "Loading…" : "Nothing matches."}</li>}
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-3 px-3 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.image ? <img src={c.image.url} alt="" className="h-9 w-12 rounded object-cover" /> : <span className="h-9 w-12 rounded bg-line-soft" />}
            <span className="min-w-0 flex-1">
              <Bn className="block truncate text-[14px]">{c.title}</Bn>
              <span className="text-[12px] text-muted">
                {c.typeLabel}
                {c.category && <> · <Bn>{c.category.name}</Bn></>}
              </span>
            </span>
            <Button size="sm" loading={busy === c.id} onClick={() => add(c)}>
              Add
            </Button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/**
 * The placements of one section on one route: reorder, pin, hide, remove,
 * add, plus what visitors actually see there right now (including items the
 * section fills automatically).
 */
export function PlacementManager({
  sectionId,
  sectionKey,
  pageKey,
  route,
  placements,
  allowedTypes,
  maxItems,
  onChanged,
}: {
  sectionId: string;
  sectionKey: string;
  pageKey: string;
  route: PageRoute;
  placements: SectionPlacement[];
  allowedTypes: ContentType[];
  maxItems: number | null;
  onChanged: () => Promise<void> | void;
}) {
  const toast = useToast();
  const { can } = useAuth();
  const canPlace = can("content.place");
  const [adding, setAdding] = useState(false);
  const [live, setLive] = useState<PublicCard[] | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const sorted = [...placements].sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || a.order - b.order);

  const loadLive = async () => {
    try {
      const query: Record<string, string> = route.kind === "TOPIC" ? { topic: String(route.query?.topic ?? "") } : route.kind === "TAB" ? { route: route.key } : {};
      const { data } = await api.get<{ sections: Record<string, { items: PublicCard[] }> }>(`/public/pages/${pageKey}`, { query });
      setLive(data.sections[sectionKey]?.items ?? []);
      setLiveError(null);
    } catch (error) {
      setLiveError(getErrorMessage(error));
    }
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberately initialises local (editable) state from data loaded by the API
    void loadLive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.id, sectionKey, placements.length]);

  const refresh = async () => {
    await onChanged();
    await loadLive();
  };

  const patch = async (p: SectionPlacement, body: Record<string, unknown>, message: string) => {
    try {
      await api.patch(`/cms/content/placements/${p.id}`, body);
      toast.success(message);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const t = index + dir;
    if (t < 0 || t >= sorted.length) return;
    const next = [...sorted];
    [next[index], next[t]] = [next[t]!, next[index]!];
    try {
      await api.post("/cms/content/placements/reorder", {
        sectionId,
        routeId: route.id,
        // Swapping across the pinned boundary swaps the pin state too, so the move sticks.
        items: next.map((p, order) => ({
          id: p.id,
          order,
          isPinned: p.id === sorted[index]!.id ? sorted[t]!.isPinned : p.id === sorted[t]!.id ? sorted[index]!.isPinned : p.isPinned,
        })),
      });
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (p: SectionPlacement) => {
    try {
      await api.delete(`/cms/content/placements/${p.id}`);
      toast.success("Removed from the section", "The content itself is unchanged.");
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const placedIds = new Set(placements.map((p) => p.content.id));

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] font-medium">
            Placed here <span className="text-muted">({placements.length}{maxItems ? ` of ${maxItems} slots` : ""})</span>
          </p>
          {canPlace && (
            <Button size="sm" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setAdding(true)}>
              Add content
            </Button>
          )}
        </div>
        {sorted.length === 0 ? (
          <EmptyState title="Nothing placed here" description="The section shows automatic content (if it fills itself) until you place something." className="rounded-md border border-dashed border-line py-8" />
        ) : (
          <ol className="divide-y divide-line-soft rounded-md border border-line">
            {sorted.map((p, index) => {
              const overflow = maxItems !== null && index >= maxItems;
              const windowNote = p.startsAt || p.endsAt ? `${p.startsAt ? `from ${formatDateTime(p.startsAt)}` : ""}${p.endsAt ? ` until ${formatDateTime(p.endsAt)}` : ""}` : null;
              return (
                <li key={p.id} className={cn("flex items-center gap-3 px-3 py-2", (overflow || !p.isVisible) && "bg-paper/80")}>
                  <span className="tnum w-5 text-right text-[12px] text-faint">{index + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.content.image ? <img src={p.content.image.url} alt="" className="h-9 w-12 shrink-0 rounded object-cover" /> : <span className="h-9 w-12 shrink-0 rounded bg-line-soft" />}
                  <span className="min-w-0 flex-1">
                    <Link href={`/admin/content/edit/${p.content.id}`} className="block truncate hover:text-brand">
                      <Bn className={cn("text-[14px]", !p.isVisible && "text-muted line-through")}>{p.content.title}</Bn>
                    </Link>
                    <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
                      {p.content.status !== "PUBLISHED" && <StatusBadge status={p.content.status} />}
                      {p.isPinned && <Badge tone="warn">Pinned</Badge>}
                      {overflow && <Badge tone="outline">Beyond the limit, not shown</Badge>}
                      {windowNote}
                    </span>
                  </span>
                  {canPlace && (
                    <span className="flex shrink-0 items-center">
                      <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                        <ArrowUpIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === sorted.length - 1} onClick={() => move(index, 1)}>
                        <ArrowDownIcon className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={p.isPinned ? "Unpin" : "Pin"} onClick={() => patch(p, { isPinned: !p.isPinned }, p.isPinned ? "Unpinned" : "Pinned")}>
                        <PinIcon className={cn("h-4 w-4", p.isPinned && "text-warn")} />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={p.isVisible ? "Hide" : "Show"} onClick={() => patch(p, { isVisible: !p.isVisible }, p.isVisible ? "Hidden here" : "Visible again")}>
                        {p.isVisible ? <EyeIcon className="h-4 w-4" /> : <EyeOffIcon className="h-4 w-4" />}
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Remove from section" onClick={() => remove(p)}>
                        <Trash2Icon className="h-4 w-4" />
                      </Button>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <div>
        <p className="mb-2 text-[13px] font-medium">What visitors see now</p>
        {liveError ? (
          <p className="text-[12.5px] text-danger">{liveError}</p>
        ) : !live ? (
          <p className="text-[12.5px] text-muted">Loading…</p>
        ) : live.length === 0 ? (
          <p className="rounded-md border border-dashed border-line px-3 py-6 text-center text-[12.5px] text-muted">This section is empty on the site.</p>
        ) : (
          <ol className="space-y-1.5">
            {live.map((card, i) => (
              <li key={card.id} className="flex items-center gap-2 rounded-md border border-line-soft bg-surface px-2 py-1.5">
                <span className="tnum w-4 text-right text-[11.5px] text-faint">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {card.image ? <img src={card.image.url} alt="" className="h-7 w-9 rounded object-cover" /> : <span className="h-7 w-9 rounded bg-line-soft" />}
                <Bn className="min-w-0 flex-1 truncate text-[13px]">{card.title}</Bn>
                <Badge tone={placedIds.has(card.id) ? "brand" : "outline"}>{placedIds.has(card.id) ? "Placed" : "Automatic"}</Badge>
              </li>
            ))}
          </ol>
        )}
      </div>
      <AddContentDialog open={adding} onClose={() => setAdding(false)} sectionId={sectionId} route={route} allowedTypes={allowedTypes} onAdded={() => void refresh()} />
    </div>
  );
}
