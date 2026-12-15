"use client";

import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, RotateCwIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { PaginationMeta } from "@/types/api";
import { cn } from "@/utils/cn";
import { Button } from "./button";

// ─── Page header & panels ────────────────────────────────────────────────────

export function PageHeader({ title, description, actions, children }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold leading-tight text-ink">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, description, actions, children, className, bodyClassName, id }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string; id?: string }) {
  return (
    <section id={id} className={cn("min-w-0 rounded-lg border border-line bg-surface", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[14px] font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>}
          </div>
          {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(bodyClassName ?? "p-4")}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon && <div className="mb-3 text-faint [&_svg]:h-8 [&_svg]:w-8">{icon}</div>}
      <p className="text-[15px] font-medium text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <p className="text-sm font-medium text-danger">{message}</p>
      {onRetry && (
        <Button size="sm" icon={<RotateCwIcon className="h-3.5 w-3.5" />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// ─── Tabs ────────────────────────────────────────────────────────────────────

export interface TabItem {
  key: string;
  label: ReactNode;
  count?: number;
  href?: string;
}

export function Tabs({ items, active, onChange, className }: { items: TabItem[]; active: string; onChange?: (key: string) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto border-b border-line scrollbar-thin", className)}>
      {items.map((item) => {
        const isActive = item.key === active;
        const inner = (
          <>
            {item.label}
            {item.count !== undefined && (
              <span className={cn("tnum rounded px-1.5 text-[11.5px]", isActive ? "bg-brand text-white" : "bg-line-soft text-muted")}>{item.count}</span>
            )}
          </>
        );
        const cls = cn(
          "-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium transition-colors",
          isActive ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink",
        );
        return item.href ? (
          <Link key={item.key} href={item.href} role="tab" aria-selected={isActive} className={cls}>
            {inner}
          </Link>
        ) : (
          <button key={item.key} type="button" role="tab" aria-selected={isActive} onClick={() => onChange?.(item.key)} className={cls}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}

// ─── Pagination ──────────────────────────────────────────────────────────────

export function Pagination({ meta, onPage }: { meta: PaginationMeta | null; onPage: (page: number) => void }) {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.total, meta.page * meta.limit);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line-soft px-4 py-3 text-[13px] text-muted">
      <span className="tnum">
        {from}–{to} of {meta.total.toLocaleString()}
      </span>
      <div className="flex items-center gap-1">
        <Button size="icon" variant="ghost" aria-label="Previous page" disabled={!meta.hasPrevPage} onClick={() => onPage(meta.page - 1)}>
          <ChevronLeftIcon className="h-4 w-4" />
        </Button>
        <span className="tnum px-2">
          {meta.page} / {meta.totalPages}
        </span>
        <Button size="icon" variant="ghost" aria-label="Next page" disabled={!meta.hasNextPage} onClick={() => onPage(meta.page + 1)}>
          <ChevronRightIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── Search input ────────────────────────────────────────────────────────────

export function SearchInput({ value, onChange, placeholder = "Search…", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-md border border-line bg-surface pl-8 pr-8 text-sm placeholder:text-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-focus/25"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-ink">
          <XIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

// ─── Dropdown menu ───────────────────────────────────────────────────────────

export interface MenuAction {
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  hidden?: boolean;
}

export function DropdownMenu({ trigger, actions, align = "right", label = "More actions" }: { trigger?: ReactNode; actions: MenuAction[]; align?: "left" | "right"; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const visible = actions.filter((a) => !a.hidden);
  if (visible.length === 0) return null;
  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 min-w-8 items-center justify-center rounded-md text-muted hover:bg-line-soft hover:text-ink"
      >
        {trigger ?? <span className="text-lg leading-none">⋯</span>}
      </button>
      {open && (
        <div role="menu" className={cn("absolute z-50 mt-1 min-w-[190px] overflow-hidden rounded-md border border-line bg-surface py-1 shadow-[0_12px_32px_-12px_rgba(20,35,42,0.35)]", align === "right" ? "right-0" : "left-0")}>
          {visible.map((action) => {
            const cls = cn(
              "flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13.5px] disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4",
              action.danger ? "text-danger hover:bg-danger-soft" : "text-ink hover:bg-brand-soft hover:text-brand",
            );
            return action.href ? (
              <Link key={action.label} role="menuitem" href={action.href} className={cls} onClick={() => setOpen(false)}>
                {action.icon}
                {action.label}
              </Link>
            ) : (
              <button
                key={action.label}
                role="menuitem"
                type="button"
                disabled={action.disabled}
                className={cls}
                onClick={() => {
                  setOpen(false);
                  action.onSelect?.();
                }}
              >
                {action.icon}
                {action.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Searchable select (combobox) ────────────────────────────────────────────

export interface ComboOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  /** Indent level for trees. */
  depth?: number;
}

export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  id,
  bn,
  clearable,
  disabled,
  invalid,
}: {
  options: ComboOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  id?: string;
  bn?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = (option: ComboOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={ref} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-invalid={invalid ? "" : undefined}
        onClick={() => {
          setOpen((v) => !v);
          setCursor(0);
        }}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left text-sm transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-focus/25 disabled:bg-paper disabled:text-muted",
          invalid ? "border-danger" : "border-line",
        )}
      >
        <span className={cn("truncate", !selected && "text-faint", bn && selected && "font-bn text-[15px]")}>{selected?.label ?? placeholder}</span>
        <span className="flex items-center gap-1">
          {clearable && selected && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="rounded p-0.5 text-faint hover:text-ink"
            >
              <XIcon className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDownIcon className="h-4 w-4 text-faint" />
        </span>
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-[220px] overflow-hidden rounded-md border border-line bg-surface shadow-[0_12px_32px_-12px_rgba(20,35,42,0.35)]">
          <div className="border-b border-line-soft p-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCursor((c) => Math.min(filtered.length - 1, c + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCursor((c) => Math.max(0, c - 1));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (filtered[cursor]) pick(filtered[cursor]);
                } else if (e.key === "Escape") setOpen(false);
              }}
              placeholder={searchPlaceholder}
              aria-controls={listId}
              className="h-8 w-full rounded border border-line px-2 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto py-1 scrollbar-thin">
            {filtered.length === 0 && <li className="px-3 py-2 text-[13px] text-muted">No matches</li>}
            {filtered.map((option, index) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled}
                onMouseEnter={() => setCursor(index)}
                onClick={() => pick(option)}
                style={{ paddingLeft: 12 + (option.depth ?? 0) * 16 }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 py-1.5 pr-3 text-sm",
                  index === cursor && "bg-brand-soft text-brand",
                  option.disabled && "cursor-not-allowed opacity-45",
                )}
              >
                <span className="min-w-0">
                  <span className={cn("block truncate", bn && "font-bn text-[15px]")}>{option.label}</span>
                  {option.hint && <span className="block truncate text-[12px] text-muted">{option.hint}</span>}
                </span>
                {option.value === value && <CheckIcon className="h-4 w-4 shrink-0 text-brand" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Table helpers ───────────────────────────────────────────────────────────

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className={cn("w-full border-collapse text-left text-[13.5px]", className)}>{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn("whitespace-nowrap border-b border-line bg-paper/70 px-4 py-2.5 text-[12px] font-medium text-muted", className)}>{children}</th>;
}

export function Td({ children, className, colSpan }: { children?: ReactNode; className?: string; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("border-b border-line-soft px-4 py-3 align-middle", className)}>
      {children}
    </td>
  );
}

/** Bangla content text in the site's typeface. */
export function Bn({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-bn", className)}>{children}</span>;
}
