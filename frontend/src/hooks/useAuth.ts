"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { validateCredentials } from "@/lib/auth";
import type { AuthUser } from "@/types/auth";

const STORAGE_KEY = "talents-gallery-user";

function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed?.username ? parsed : null;
  } catch {
    return null;
  }
}

function setStoredUser(user: AuthUser | null) {
  if (typeof window === "undefined") return;
  if (user) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else sessionStorage.removeItem(STORAGE_KEY);
}

export function useAuth() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(getStoredUser());
    setReady(true);
  }, []);

  const login = useCallback(
    (username: string, password: string) => {
      const result = validateCredentials(username, password);
      if (result.success && result.user) {
        setStoredUser(result.user);
        setUser(result.user);
        router.push("/gallery");
        return { success: true as const };
      }
      return { success: false as const, errorMessage: result.errorMessage };
    },
    [router]
  );

  const logout = useCallback(() => {
    setStoredUser(null);
    setUser(null);
    router.push("/login");
  }, [router]);

  return { user, ready, login, logout };
}
