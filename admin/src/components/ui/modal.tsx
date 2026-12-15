"use client";

import { AlertTriangleIcon, XIcon } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import { Button } from "./button";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  /** Slide-in panel from the right instead of a centered dialog. */
  side?: boolean;
}

const noopSubscribe = () => () => {};

const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-6xl" };

export function Modal({ open, onClose, title, description, children, footer, size = "md", side }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  // false during server rendering (no document there), true in the browser.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const titleId = useId();
  // The latest onClose, so a parent passing a new function each render doesn't re-run the focus effect.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    // A dropdown inside the dialog handles (and prevents) its own Escape first.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && onCloseRef.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const focusable = panel.current?.querySelector<HTMLElement>("input, textarea, select, button:not([data-close])");
    (focusable ?? panel.current)?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className={cn("fixed inset-0 z-[150] flex", side ? "justify-end" : "items-start justify-center overflow-y-auto p-4 sm:pt-[8vh]")}>
      <div className="fixed inset-0 bg-ink/45" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative flex w-full flex-col bg-surface shadow-[0_24px_64px_-24px_rgba(20,35,42,0.5)] focus:outline-none",
          side ? "h-full max-w-xl border-l border-line" : cn("max-h-[86vh] rounded-lg border border-line", widths[size]),
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[15px] font-semibold text-ink">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
          </div>
          <button type="button" data-close onClick={onClose} aria-label="Close" className="rounded p-1 text-faint hover:bg-line-soft hover:text-ink">
            <XIcon className="h-4 w-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper/60 px-5 py-3">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

// ─── Confirm dialog (promise based) ──────────────────────────────────────────

interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback<ConfirmFn>((options) => new Promise((resolve) => setState({ ...options, resolve })), []);
  const close = (value: boolean) => {
    state?.resolve(value);
    setState(null);
  };
  return (
    <ConfirmContext value={confirm}>
      {children}
      <Modal
        open={Boolean(state)}
        onClose={() => close(false)}
        size="sm"
        title={
          <span className="flex items-center gap-2">
            {state?.tone !== "primary" && <AlertTriangleIcon className="h-4 w-4 text-danger" />}
            {state?.title}
          </span>
        }
        footer={
          <>
            <Button onClick={() => close(false)}>Cancel</Button>
            <Button variant={state?.tone === "primary" ? "primary" : "danger"} onClick={() => close(true)}>
              {state?.confirmLabel ?? "Confirm"}
            </Button>
          </>
        }
      >
        <div className="text-sm leading-relaxed text-ink-2">{state?.message}</div>
      </Modal>
    </ConfirmContext>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return context;
}
