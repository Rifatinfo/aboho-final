"use client";

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, setSessionExpiredHandler } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import type { LoginInput, StaffUser } from "@/types/user";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "forbidden";
/** Staff use the admin portal; writers use the writer workspace (/writer). */
export type AuthMode = "staff" | "writer";

export interface AuthContextValue {
  user: StaffUser | null;
  status: AuthStatus;
  mode: AuthMode | null;
  login: (input: LoginInput) => Promise<StaffUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Whether the signed-in staff member's role grants this permission. */
  can: (permission: string) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Holds the signed-in staff member (or writer) and their permissions. Tokens
 * live in httpOnly cookies set by the API. /cms/me answers 403 for anyone who
 * isn't staff; a writer then answers /writer/me and gets the writer
 * workspace. Site users are kept out. The API checks every permission again
 * on each request.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [mode, setMode] = useState<AuthMode | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const staff = await authService.getStaff(signal);
      setUser(staff);
      setMode("staff");
      setStatus("authenticated");
      return staff;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (error instanceof ApiError && error.status === 403) {
        // Not staff: maybe a writer.
        const writer = await authService.getWriter(signal).catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") throw e;
          return null;
        });
        if (writer) {
          setUser(writer);
          setMode("writer");
          setStatus("authenticated");
          return writer;
        }
      }
      setUser(null);
      setMode(null);
      if (error instanceof ApiError && error.status === 403) {
        // Signed in, but not staff: end that session so the login page is usable.
        await authService.logout().catch(() => undefined);
        setStatus("forbidden");
      } else {
        if (!(error instanceof ApiError) || error.status !== 401) console.error(error);
        setStatus("unauthenticated");
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the session once on mount; state is set when the request settles
    load(controller.signal).catch(() => undefined);
    setSessionExpiredHandler(() => {
      setUser(null);
      setMode(null);
      setStatus("unauthenticated");
    });
    return () => {
      controller.abort();
      setSessionExpiredHandler(null);
    };
  }, [load]);

  const login = useCallback(
    async (input: LoginInput) => {
      await authService.login(input);
      try {
        return await load();
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          throw new Error("This account does not have access to the admin portal.");
        }
        throw error;
      }
    },
    [load],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setMode(null);
      setStatus("unauthenticated");
    }
  }, []);

  const refresh = useCallback(async () => {
    await load().catch(() => undefined);
  }, [load]);

  const can = useCallback((permission: string) => Boolean(user?.permissions.includes(permission)), [user]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, mode, login, logout, refresh, can }),
    [user, status, mode, login, logout, refresh, can],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
