"use client";

import { ArrowRightIcon, CheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TypeIcon } from "@/components/content/dynamic-fields";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { Bn, ErrorState, PageHeader, Panel } from "@/components/ui/kit";
import { LoadingBlock } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { api, getErrorMessage } from "@/lib/api-client";
import type { ContentType } from "@/types/cms";
import type { WriterMeta } from "@/types/editorial";
import { cn } from "@/utils/cn";

export default function NewPiecePage() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const meta = useApi<WriterMeta>("/writer/meta");
  const [type, setType] = useState<ContentType | null>(null);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const start = async (event: FormEvent) => {
    event.preventDefault();
    if (!type) return;
    setCreating(true);
    try {
      const { data } = await api.post<{ id: string }>("/writer/content", { type, title: title.trim() });
      router.replace(`/writer/content/${data.id}`);
    } catch (error) {
      toast.error("Couldn’t start the draft", getErrorMessage(error));
      setCreating(false);
    }
  };

  if (meta.error) return <ErrorState message={meta.error} onRetry={meta.reload} />;
  if (!meta.data) return <LoadingBlock rows={6} />;

  return (
    <form onSubmit={start} className="mx-auto max-w-4xl">
      <PageHeader title="Start a new piece" description="Choose the format first: it decides which fields the piece needs. Your draft saves itself as you write." />
      {!user?.editor && (
        <p className="mb-5 rounded-lg border border-warn/40 bg-warn-soft px-4 py-3 text-[13px] text-warn">
          You don’t have an editor assigned yet. You can write, but you can submit only once an editor adds you to their team.
        </p>
      )}
      <Panel title="Format">
        <ul className="grid gap-3 sm:grid-cols-2">
          {meta.data.types.map((t) => {
            const on = type === t.type;
            return (
              <li key={t.type}>
                <button
                  type="button"
                  onClick={() => setType(t.type)}
                  aria-pressed={on}
                  className={cn(
                    "relative flex h-full w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                    on ? "border-brand bg-brand-soft/60 ring-2 ring-brand/20" : "border-line hover:border-brand/50 hover:bg-paper",
                  )}
                >
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md", on ? "bg-brand text-white" : "bg-line-soft text-ink-2")}>
                    <TypeIcon name={t.icon} className="h-4.5 w-4.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-baseline gap-2">
                      <span className="text-[14px] font-semibold text-ink">{t.label}</span>
                      <Bn className="text-[13.5px] text-muted">{t.labelBn}</Bn>
                    </span>
                    <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{t.description}</span>
                  </span>
                  {on && <CheckIcon className="absolute right-3 top-3 h-4 w-4 text-brand" />}
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Working title" className="mt-5" description="Optional — you can change it any time.">
        <Field label="Title">
          {(id) => <Textarea id={id} bn rows={2} value={title} onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))} className="text-[18px] font-semibold" placeholder="শিরোনাম লিখুন" />}
        </Field>
      </Panel>
      <div className="mt-5 flex justify-end">
        <Button type="submit" variant="primary" disabled={!type} loading={creating} icon={<ArrowRightIcon className="h-4 w-4" />}>
          Start writing
        </Button>
      </div>
    </form>
  );
}
