"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/utils/cn";

/** Small pieces the editor's toolbars, menus and node views are built from. */

export function ToolbarButton({
  label,
  shortcut,
  active,
  disabled,
  danger,
  onClick,
  children,
  className,
}: {
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      // Keep the editor's selection when clicking toolbar buttons.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-ink-2 transition-colors [&_svg]:h-[17px] [&_svg]:w-[17px]",
        "hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-40",
        active && "bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand",
        danger && "hover:bg-danger-soft hover:text-danger",
        className,
      )}
    >
      {children}
    </button>
  );
}

export const ToolbarSeparator = () => <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />;

export function ToolbarGroup({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5">
      {children}
    </div>
  );
}

/**
 * A toolbar dropdown: opens below its trigger, closes on outside click,
 * Escape or a pick. Arrow keys move between the menu's buttons.
 */
export function Dropdown({
  label,
  trigger,
  children,
  active,
  width = "w-56",
  align = "left",
  caret = true,
  disabled,
  triggerClassName,
}: {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  active?: boolean;
  width?: string;
  align?: "left" | "right";
  caret?: boolean;
  disabled?: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    // Focus the first item for keyboard users.
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>("button:not(:disabled), input")?.focus());
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
      ref.current?.querySelector<HTMLElement>("button")?.focus();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = items[(index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  return (
    <div ref={ref} className="relative shrink-0" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-8 items-center gap-1 rounded-md px-1.5 text-[13px] text-ink-2 transition-colors [&_svg]:h-[17px] [&_svg]:w-[17px]",
          "hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-40",
          (open || active) && "bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand",
          triggerClassName,
        )}
      >
        {trigger}
        {caret && <ChevronDownIcon className="!h-3.5 !w-3.5 opacity-60" />}
      </button>
      {open && (
        <div
          id={id}
          ref={panelRef}
          role="menu"
          className={cn("absolute top-full z-50 mt-1 max-h-[70vh] overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg", width, align === "right" ? "right-0" : "left-0")}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  icon,
  label,
  hint,
  active,
  disabled,
  danger,
  onSelect,
  className,
}: {
  icon?: ReactNode;
  label: ReactNode;
  hint?: string;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  onSelect: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] text-ink-2 transition-colors [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0",
        "hover:bg-paper hover:text-ink focus:bg-paper focus:outline-none disabled:pointer-events-none disabled:opacity-40",
        active && "text-brand",
        danger && "text-danger hover:bg-danger-soft hover:text-danger focus:bg-danger-soft",
        className,
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">{label}</span>
      {hint && <span className="text-[11px] text-faint">{hint}</span>}
      {active && <CheckIcon className="!h-3.5 !w-3.5 text-brand" />}
    </button>
  );
}

export const MenuLabel = ({ children }: { children: ReactNode }) => (
  <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-faint">{children}</p>
);

export const MenuDivider = () => <div className="my-1 h-px bg-line-soft" />;

/** Colour swatches with a "none" option. */
export function Swatches({ colors, value, onPick, noneLabel }: { colors: { label: string; value: string }[]; value: string | null; onPick: (color: string | null) => void; noneLabel: string }) {
  return (
    <div className="p-1.5">
      <div className="grid grid-cols-4 gap-1.5">
        {colors.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            aria-label={c.label}
            aria-pressed={value === c.value}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(c.value)}
            className={cn(
              "h-8 rounded-md border border-black/10 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
              value === c.value && "ring-2 ring-brand ring-offset-1",
            )}
            style={{ backgroundColor: c.value }}
          />
        ))}
      </div>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onPick(null)}
        className="mt-2 w-full rounded-md border border-line py-1.5 text-[12.5px] text-ink-2 hover:bg-paper focus-visible:outline-2 focus-visible:outline-focus"
      >
        {noneLabel}
      </button>
    </div>
  );
}
