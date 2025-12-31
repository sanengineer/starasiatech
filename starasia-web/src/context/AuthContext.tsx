"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AuthResponse, AuthUser, UserRole } from "@/lib/types";

export interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (resp: AuthResponse) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getStoredAuth(): { token: string | null; user: AuthUser | null } {
  if (typeof window === "undefined") return { token: null, user: null };
  const token = window.localStorage.getItem("token");
  const userRaw = window.localStorage.getItem("user");
  const user = userRaw ? (JSON.parse(userRaw) as AuthUser) : null;
  return { token, user };
}

function roleHome(role: UserRole): string {
  return role === "ADMIN" ? "/admin/dashboard" : "/dashboard";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const stored = getStoredAuth();
    setToken(stored.token);
    setUser(stored.user);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    return {
      token,
      user,
      isAuthenticated: Boolean(token && user),
      login: (resp: AuthResponse) => {
        window.localStorage.setItem("token", resp.token);
        window.localStorage.setItem("user", JSON.stringify(resp.user));
        setToken(resp.token);
        setUser(resp.user);
        router.push(roleHome(resp.user.role));
      },
      logout: () => {
        window.localStorage.removeItem("token");
        window.localStorage.removeItem("user");
        setToken(null);
        setUser(null);
        router.push("/login");
      },
    };
  }, [token, user, router]);

  useEffect(() => {
    // simple client-side guarding
    if (!user || !token) return;
    if (pathname === "/login" || pathname === "/register") {
      router.replace(roleHome(user.role));
    }
  }, [pathname, router, token, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
