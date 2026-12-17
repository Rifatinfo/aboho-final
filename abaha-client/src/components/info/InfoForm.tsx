"use client";

import { useState, type FormEvent } from "react";
import { SendIcon } from "lucide-react";

export type FormOption = { label: string; value?: string; email?: string };

export type FormField = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "url" | "select" | "textarea";
  required?: boolean;
  /** Half a row from the `sm` breakpoint on; two half fields in a row share it. */
  half?: boolean;
  autoComplete?: string;
  /** Select options. An option with an `email` sends the message to that address. */
  options?: FormOption[];
};

const FIELD =
  "mt-1 block w-full border border-ink-line bg-white px-4 text-base text-ink outline-none transition-colors duration-150 focus:border-brand";

function Label({ htmlFor, children, required }: { htmlFor: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-[15px] font-bold leading-6 text-ink">
      {children}
      {required && (
        <span aria-hidden="true" className="ml-1 text-[#1ba7bd]">
          *
        </span>
      )}
    </label>
  );
}

function Control({ id, field }: { id: string; field: FormField }) {
  const { name, type = "text", required, autoComplete, options } = field;
  if (type === "select") {
    return (
      <select id={id} name={name} defaultValue="0" className={`${FIELD} h-[53px] pl-5`}>
        {options?.map((o, i) => (
          <option key={o.label} value={i}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  if (type === "textarea") {
    return <textarea id={id} name={name} required={required} rows={5} className={`${FIELD} h-[138px] resize-y py-3`} />;
  }
  return <input id={id} name={name} type={type} required={required} autoComplete={autoComplete} className={`${FIELD} h-[49px]`} />;
}

/**
 * The forms of the information pages. There is no inbox on the server for them yet, so
 * sending opens the visitor's email app with the message filled in: addressed to `to`,
 * or to the desk of the chosen select option when that option has an `email`.
 */
export function InfoForm({ id, to, subject, fields }: { id: string; to: string; subject: string; fields: FormField[] }) {
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    let address = to;
    let topic = subject;
    const lines: string[] = [];
    let message = "";
    for (const f of fields) {
      const raw = String(form.get(f.name) ?? "").trim();
      if (f.type === "select") {
        const option = f.options?.[Number(raw)] ?? f.options?.[0];
        if (!option) continue;
        if (option.email) {
          address = option.email;
          topic = option.label;
        } else lines.push(`${f.label}: ${option.value ?? option.label}`);
      } else if (f.type === "textarea") {
        message = raw;
      } else if (raw) {
        lines.push(`${f.label}: ${raw}`);
      }
    }
    const name = String(form.get("name") ?? "").trim();
    const title = String(form.get("title") ?? "").trim();
    const mailSubject = [topic, title || name].filter(Boolean).join(" — ");
    const body = message ? `${message}\n\n—\n${lines.join("\n")}` : lines.join("\n");
    window.location.href = `mailto:${address}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <form
      id={id}
      onSubmit={onSubmit}
      className="scroll-mt-28 border border-ink-line bg-white p-6 shadow-[0_30px_60px_-30px_rgba(11,74,99,0.25)] md:px-8 md:pb-8 md:pt-[30px]"
    >
      <div className="grid gap-x-5 gap-y-[18px] sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
            <Label htmlFor={`${id}-${f.name}`} required={f.required}>
              {f.label}
            </Label>
            <Control id={`${id}-${f.name}`} field={f} />
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <p role="status" className="text-[13px] text-ink-muted">
          {sent ? "আপনার ইমেইল অ্যাপে বার্তাটি তৈরি হয়েছে — সেখান থেকে পাঠিয়ে দিন।" : "* চিহ্নিত ঘর পূরণ করা আবশ্যক"}
        </p>
        <button
          type="submit"
          className="inline-flex h-[46px] items-center gap-2 rounded-sm bg-brand px-[29px] text-[15px] font-bold text-white transition-colors duration-150 hover:bg-brand-dark"
        >
          <SendIcon aria-hidden="true" className="h-4 w-4" />
          পাঠান
        </button>
      </div>
    </form>
  );
}

/**
 * A button that picks an option in a form's select and brings the form into view:
 * "প্যাকেজটি বেছে নিন" on the advertise page, the arrow of an open position on careers.
 */
export function PickOption({
  selectId,
  index,
  className,
  label,
  children,
}: {
  selectId: string;
  index: number;
  className?: string;
  label?: string;
  children: React.ReactNode;
}) {
  function pick() {
    const select = document.getElementById(selectId);
    if (!(select instanceof HTMLSelectElement)) return;
    select.value = String(index);
    select.form?.scrollIntoView({ behavior: "smooth", block: "start" });
    select.focus({ preventScroll: true });
  }
  return (
    <button type="button" onClick={pick} aria-label={label} className={className}>
      {children}
    </button>
  );
}
