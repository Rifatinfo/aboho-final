import type { PaginationMeta } from "@/types/api";
import { Button } from "./button";

export function Pagination({ meta, onPageChange }: { meta: PaginationMeta; onPageChange: (page: number) => void }) {
  if (meta.totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 text-sm">
      <span className="text-subtle">
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={!meta.hasPrevPage} onClick={() => onPageChange(meta.page - 1)}>
          Previous
        </Button>
        <Button size="sm" variant="secondary" disabled={!meta.hasNextPage} onClick={() => onPageChange(meta.page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}
