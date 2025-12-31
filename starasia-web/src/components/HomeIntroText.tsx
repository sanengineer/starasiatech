"use client";

import { useAuth } from "@/context/AuthContext";

export function HomeIntroText() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) return null;

  return (
    <p className="text-sm text-black/70">
      Lihat daftar buku yang tersedia. Login untuk mengajukan sewa.
    </p>
  );
}
