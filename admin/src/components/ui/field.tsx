"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import {
  Children,
  forwardRef,
  Fragment,
  isValidElement,
  useId,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";

/** Default width/height, unless the caller sets its own (plain class order can't override them). */
const size = (className: string | undefined, height?: string) =>
  cn(!/(^|\s)w-/.test(className ?? "") && "w-full", height && !/(^|\s)h-/.test(className ?? "") && height);

const control =
  "max-w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-faint transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-focus/25 disabled:bg-paper disabled:text-muted aria-[invalid=true]:border-danger";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { bn?: boolean }>(
  function Input({ className, bn, ...props }, ref) {
    return <input ref={ref} className={cn(control, size(className, "h-9"), bn && "font-bn text-[15px]", className)} {...props} />;
  },
);

/**
 * A password input with a show/hide button. Takes the same props as Input
 * (type is fixed); the button is a real button with an accessible label.
 */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "type">>(
  function PasswordInput({ className, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOffIcon : EyeIcon;
    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cn(control, size(className, "h-9"), "pr-10", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          title={visible ? "Hide password" : "Show password"}
          disabled={props.disabled}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus/40 disabled:pointer-events-none"
        >
          <Icon aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { bn?: boolean }>(
  function Textarea({ className, bn, rows = 3, ...props }, ref) {
    return <textarea ref={ref} rows={rows} className={cn(control, size(className), "py-2 leading-relaxed", bn && "font-bn text-[15px]", className)} {...props} />;
  },
);

/**
 * A shadcn-style select (Radix Select underneath) in the console's colours.
 * Takes the same props as a native <select> — `value`, `onChange(e)` with
 * `e.target.value`, and <option> children — so every form uses it unchanged.
 */
type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children" | "onChange" | "value" | "defaultValue"> & {
  children?: ReactNode;
  value?: string | number;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  placeholder?: string;
};

// Radix doesn't allow "" as an item value; the console uses it for "All …" / "Choose…".
const EMPTY = "__empty__";
const toItem = (value: string) => (value === "" ? EMPTY : value);
const fromItem = (value: string) => (value === EMPTY ? "" : value);

function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function readOptions(children: ReactNode): { value: string; label: ReactNode; text: string }[] {
  const out: { value: string; label: ReactNode; text: string }[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; value?: string | number }>(child)) return;
    if (child.type === Fragment) out.push(...readOptions(child.props.children));
    else if (child.type === "option") {
      const text = textOf(child.props.children);
      out.push({ value: String(child.props.value ?? text), label: child.props.children, text });
    }
  });
  return out;
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  { className, children, value, defaultValue, onChange, disabled, placeholder = "Choose…", id, name, required, ...aria },
  ref,
) {
  const options = readOptions(children);
  const change = (next: string) => {
    const v = fromItem(next);
    onChange?.({ target: { value: v, name }, currentTarget: { value: v, name } } as unknown as ChangeEvent<HTMLSelectElement>);
  };
  return (
    <SelectPrimitive.Root
      value={value === undefined ? undefined : toItem(String(value))}
      defaultValue={defaultValue === undefined ? undefined : toItem(defaultValue)}
      onValueChange={change}
      disabled={disabled}
      name={name}
      required={required}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        {...(aria as Record<string, unknown>)}
        className={cn(
          control,
          size(className, "h-9"),
          "group inline-flex items-center justify-between gap-2 text-left data-[placeholder]:text-faint data-[state=open]:border-brand data-[state=open]:ring-2 data-[state=open]:ring-focus/25 disabled:cursor-not-allowed",
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-data-[state=open]:rotate-180" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          collisionPadding={8}
          className="relative z-[200] max-h-[min(var(--radix-select-content-available-height),340px)] min-w-[var(--radix-select-trigger-width)] max-w-[min(480px,calc(100vw-16px))] overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-[0_16px_40px_-16px_rgba(20,35,42,0.35)]"
        >
          <SelectPrimitive.ScrollUpButton className="flex h-6 cursor-default items-center justify-center text-muted">
            <ChevronUpIcon className="h-4 w-4" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="p-1">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={toItem(o.value)}
                textValue={o.text}
                className="relative flex w-full cursor-pointer select-none items-center rounded-md py-1.5 pl-2.5 pr-8 text-[13.5px] text-ink-2 outline-none transition-colors data-[disabled]:pointer-events-none data-[highlighted]:bg-brand-soft data-[highlighted]:text-brand data-[state=checked]:font-medium data-[state=checked]:text-brand data-[disabled]:opacity-50"
              >
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2.5 inline-flex items-center">
                  <CheckIcon className="h-4 w-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="flex h-6 cursor-default items-center justify-center text-muted">
            <ChevronDownIcon className="h-4 w-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});

interface FieldProps {
  label: ReactNode;
  children: (id: string, describedBy: string | undefined) => ReactNode;
  help?: ReactNode;
  error?: string | null;
  required?: boolean;
  className?: string;
  aside?: ReactNode;
}

/** Label + control + help/error text, wired for screen readers. */
export function Field({ label, children, help, error, required, className, aside }: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
          {label}
          {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
        </label>
        {aside}
      </div>
      {children(id, help || error ? helpId : undefined)}
      {error ? (
        <p id={helpId} className="text-[12.5px] text-danger">
          {error}
        </p>
      ) : help ? (
        <p id={helpId} className="text-[12.5px] leading-snug text-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
          checked ? "bg-brand" : "bg-[#c5d0d4]",
        )}
      >
        <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </button>
      {(label || description) && (
        <label htmlFor={id} className="min-w-0 cursor-pointer">
          {label && <span className="block text-sm font-medium text-ink">{label}</span>}
          {description && <span className="block text-[12.5px] text-muted">{description}</span>}
        </label>
      )}
    </div>
  );
}

export function Checkbox({ checked, onChange, label, className, ...rest }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; className?: string; "aria-label"?: string }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-line accent-[var(--brand)]"
        {...rest}
      />
      {label}
    </label>
  );
}
