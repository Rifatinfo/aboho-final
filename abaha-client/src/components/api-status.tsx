"use client";

import { useEffect, useState } from "react";
import { API_ENDPOINTS } from "@/constants/api-endpoints";
import { api } from "@/lib/api-client";
import { cn } from "@/utils/cn";

type Health = { status: "ok" | "degraded"; database: "up" | "down" };
type State = { kind: "loading" } | { kind: "ok"; health: Health } | { kind: "error" };

/** Live badge showing whether the Express API and its database are reachable. */
export function ApiStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Health>(API_ENDPOINTS.HEALTH, { signal: controller.signal })
      .then(({ data }) => setState({ kind: "ok", health: data }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ kind: "error" });
      });
    return () => controller.abort();
  }, []);

  const { label, dot } =
    state.kind === "loading"
      ? { label: "Checking API…", dot: "bg-zinc-400 animate-pulse" }
      : state.kind === "error"
        ? { label: "API unreachable", dot: "bg-red-500" }
        : state.health.database === "up"
          ? { label: "API online · database connected", dot: "bg-emerald-500" }
          : { label: "API online · database down", dot: "bg-amber-500" };

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium">
      <span className={cn("size-2 rounded-full", dot)} aria-hidden />
      {label}
    </span>
  );
}
