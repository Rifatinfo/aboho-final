"use client";

import { ArrowDownIcon, ArrowUpIcon, ExternalLinkIcon, FolderPlusIcon, PencilIcon, TagsIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/field";
import { Bn, DropdownMenu, EmptyState, Table, Td, Th } from "@/components/ui/kit";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { Category } from "@/types/cms";
import { cn } from "@/utils/cn";
import { DeleteCategoryDialog } from "./category-form";

/**
 * Categories as a tree (main categories with their subcategories under them),
 * or a flat list of subcategories. Order changes save immediately.
 */
export function CategoryTable({ categories, onChange, mode }: { categories: Category[]; onChange: () => Promise<void>; mode: "tree" | "subcategories" }) {
  const toast = useToast();
  const { can } = useAuth();
  const manage = can("structure.manage");
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const rows = useMemo(() => {
    const out: (Category & { depth: number; siblings: Category[] })[] = [];
    const walk = (parentId: string | null, depth: number) => {
      const siblings = categories.filter((c) => c.parentId === parentId).sort((a, b) => a.order - b.order);
      siblings.forEach((c) => {
        out.push({ ...c, depth, siblings });
        walk(c.id, depth + 1);
      });
    };
    if (mode === "tree") walk(null, 0);
    else
      categories
        .filter((c) => c.parentId)
        .forEach((c) => {
          const parentId = c.parentId;
          out.push({ ...c, depth: 0, siblings: categories.filter((s) => s.parentId === parentId).sort((a, b) => a.order - b.order) });
        });
    return out;
  }, [categories, mode]);

  const patch = async (category: Category, body: Partial<Category>, message: string) => {
    setBusy(category.id);
    try {
      await api.patch(`/cms/categories/${category.id}`, body);
      toast.success(message);
      await onChange();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const move = async (row: (typeof rows)[number], dir: -1 | 1) => {
    const list = [...row.siblings];
    const index = list.findIndex((c) => c.id === row.id);
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target]!, list[index]!];
    setBusy(row.id);
    try {
      await api.post("/cms/categories/reorder", { items: list.map((c, order) => ({ id: c.id, order })) });
      await onChange();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<TagsIcon />}
        title={mode === "tree" ? "No categories" : "No subcategories yet"}
        description={mode === "tree" ? "Run the seed to import the site's categories." : "Open a main category and add subcategories under it."}
      />
    );
  }

  return (
    <>
      <Table>
        <thead>
          <tr>
            <Th className="w-16">Order</Th>
            <Th>Name</Th>
            {mode === "subcategories" && <Th>Parent</Th>}
            <Th>Frontend route</Th>
            <Th className="text-right">Content</Th>
            <Th>Active</Th>
            <Th>In menu</Th>
            <Th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const index = row.siblings.findIndex((s) => s.id === row.id);
            const parent = categories.find((c) => c.id === row.parentId);
            return (
              <tr key={row.id} className={cn("hover:bg-paper/60", busy === row.id && "opacity-60")}>
                <Td>
                  <div className="flex items-center">
                    <Button size="icon" variant="ghost" aria-label={`Move ${row.name} up`} disabled={!manage || index === 0} onClick={() => move(row, -1)}>
                      <ArrowUpIcon className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={`Move ${row.name} down`} disabled={!manage || index === row.siblings.length - 1} onClick={() => move(row, 1)}>
                      <ArrowDownIcon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Td>
                <Td>
                  <Link href={`/admin/categories/${row.id}`} className="flex items-center gap-2" style={{ paddingLeft: row.depth * 22 }}>
                    {row.depth > 0 && <span className="text-faint">└</span>}
                    <Bn className={cn("text-[15px] hover:text-brand", row.depth === 0 && "font-semibold")}>{row.name}</Bn>
                    {mode === "tree" && (row.childCount ?? 0) > 0 && <Badge tone="outline">{row.childCount} sub</Badge>}
                  </Link>
                </Td>
                {mode === "subcategories" && (
                  <Td>
                    <Link href={`/admin/categories/${parent?.id}`} className="hover:text-brand">
                      <Bn>{parent?.name}</Bn>
                    </Link>
                  </Td>
                )}
                <Td>
                  <span className="font-mono text-[12px] text-muted">/news?topic={row.slug}</span>
                </Td>
                <Td className="tnum text-right">
                  <Link href={`/admin/content?categoryId=${row.id}`} className="hover:text-brand">
                    {row.contentCount}
                  </Link>
                </Td>
                <Td>
                  <Switch checked={row.isActive} disabled={!manage} onChange={(v) => patch(row, { isActive: v }, v ? "Category activated" : "Category deactivated")} />
                </Td>
                <Td>
                  <Switch checked={row.showInMenu} disabled={!manage} onChange={(v) => patch(row, { showInMenu: v }, v ? "Shown in the menu" : "Hidden from the menu")} />
                </Td>
                <Td>
                  <DropdownMenu
                    actions={[
                      { label: "Edit", icon: <PencilIcon />, href: `/admin/categories/${row.id}` },
                      { label: "Add subcategory", icon: <FolderPlusIcon />, hidden: !manage, href: `/admin/categories/create?parentId=${row.id}` },
                      { label: "View on site", icon: <ExternalLinkIcon />, onSelect: () => window.open(`${env.siteUrl}/news?topic=${encodeURIComponent(row.slug)}`, "_blank") },
                      { label: "Delete", icon: <Trash2Icon />, danger: true, hidden: !manage, onSelect: () => setDeleting(row) },
                    ]}
                  />
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <DeleteCategoryDialog category={deleting} categories={categories} onClose={() => setDeleting(null)} onDeleted={() => void onChange()} />
    </>
  );
}
