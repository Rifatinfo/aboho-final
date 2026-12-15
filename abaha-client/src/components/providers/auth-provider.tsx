"use client";

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, setSessionExpiredHandler } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import type { LoginInput, RegisterInput, User } from "@/types/user";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  /** Replace the cached user after a profile/avatar update. */
  setUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Holds the current user on the client. Tokens live in httpOnly cookies set by
 * the API, so the browser never stores or reads them directly.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const setUser = useCallback((next: User | null) => {
    setUserState(next);
    setStatus(next ? "authenticated" : "unauthenticated");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    authService
      .getCurrentUser(controller.signal)
      .then(setUser)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Expected, not errors: 401 = not signed in, 0 = API unreachable (e.g. not
        // started yet). The public site works fine either way, so stay quiet.
        const expected = error instanceof ApiError && (error.status === 401 || error.status === 0);
        if (!expected) console.error(error);
        setUser(null);
      });

    setSessionExpiredHandler(() => setUser(null));
    return () => {
      controller.abort();
      setSessionExpiredHandler(null);
    };
  }, [setUser]);

  const login = useCallback(
    async (input: LoginInput) => {
      const loggedIn = await authService.login(input);
      setUser(loggedIn);
      return loggedIn;
    },
    [setUser],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const created = await authService.register(input);
      setUser(created);
      return created;
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, [setUser]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, logout, setUser }),
    [user, status, login, register, logout, setUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
