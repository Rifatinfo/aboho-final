"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import type { PaginationMeta } from "@/types/api";

type QueryValue = string | number | boolean | undefined | null;

export interface ApiState<T, X = Record<string, unknown>> {
  data: T | null;
  meta: PaginationMeta | null;
  /** Extra top-level keys of the response (e.g. counts, filters). */
  extra: X;
  error: string | null;
  loading: boolean;
  /** Refetch; resolves when done. */
  reload: () => Promise<void>;
  /** Replace the cached data locally (optimistic updates). */
  setData: (updater: T | ((current: T | null) => T)) => void;
}

interface Snapshot<T, X> {
  key: string;
  data: T | null;
  meta: PaginationMeta | null;
  extra: X;
  error: string | null;
}

/**
 * Loads a GET endpoint and keeps it in state. Pass `null` as the path to skip.
 * Re-fetches whenever the path or query change; stale responses are ignored.
 * `loading` is true until the response for the current path/query arrives
 * (previous data stays visible meanwhile).
 */
export function useApi<T, X = Record<string, unknown>>(path: string | null, query?: Record<string, QueryValue>): ApiState<T, X> {
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : "";
  const [snap, setSnap] = useState<Snapshot<T, X>>({ key: "", data: null, meta: null, extra: {} as X, error: null });
  const [reloading, setReloading] = useState(false);
  const latest = useRef(0);

  const run = useCallback(async () => {
    if (!path) return;
    const id = ++latest.current;
    try {
      const query = JSON.parse(key.slice(path.length + 1)) as Record<string, QueryValue>;
      const response = await apiRequest<T>(path, { query });
      if (id !== latest.current) return;
      const { data, meta, ...others } = response as typeof response & Record<string, unknown>;
      const rest = Object.fromEntries(Object.entries(others).filter(([k]) => k !== "success" && k !== "message"));
      setSnap({ key, data, meta: meta ?? null, extra: rest as X, error: null });
    } catch (err) {
      if (id !== latest.current) return;
      setSnap((s) => ({ ...s, key, error: getErrorMessage(err, "Could not load this data") }));
    }
  }, [path, key]);

  useEffect(() => {
    // The request's result is stored asynchronously in `run`.
    void run();
  }, [run]);

  const reload = useCallback(async () => {
    setReloading(true);
    try {
      await run();
    } finally {
      setReloading(false);
    }
  }, [run]);

  const setData = useCallback((updater: T | ((current: T | null) => T)) => {
    setSnap((s) => ({ ...s, data: typeof updater === "function" ? (updater as (c: T | null) => T)(s.data) : updater }));
  }, []);

  return {
    data: snap.data,
    meta: snap.meta,
    extra: snap.extra,
    error: snap.key === key ? snap.error : null,
    loading: Boolean(path) && (snap.key !== key || reloading),
    reload,
    setData,
  };
}

/** Debounced copy of a value (search boxes). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
