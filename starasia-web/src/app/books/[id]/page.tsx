"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Book } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function BookDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const resp = await api.get<Book>(`/books/${params.id}`);
        setBook(resp.data);
      } catch (err: any) {
        setError(err?.response?.data?.message ?? "Gagal memuat detail buku");
      }
    }

    if (params?.id) load();
  }, [params?.id]);

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-3xl px-4 py-10 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Detail Buku</h1>
          <Button variant="outline" onClick={() => router.back()}>
            Kembali
          </Button>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <Card>
          <CardHeader>
            <CardTitle>{book?.title ?? "Loading..."}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              <span className="text-black/60">Penulis:</span> {book?.author}
            </p>
            <p className="text-sm">
              <span className="text-black/60">Kategori:</span> {book?.category}
            </p>
            <p className="text-sm">
              <span className="text-black/60">Stok:</span> {book?.stock}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
