"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

export function HomeAuthActions() {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated) {
    const href = user?.role === "ADMIN" ? "/admin/dashboard" : "/dashboard";
    const label = user?.role === "ADMIN" ? "Dashboard Admin" : "Dashboard";

    return (
      <div className="flex gap-2">
        <Link href={href}>
          <Button>{label}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <Link href="/login">
        <Button>Login</Button>
      </Link>
      <Link href="/register">
        <Button variant="outline">Register</Button>
      </Link>
    </div>
  );
}
