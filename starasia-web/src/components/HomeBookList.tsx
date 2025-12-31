"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import type { Book } from "@/lib/types";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type DurationUnit = "hourly" | "daily" | "weekly";

function toDurationMinutes(unit: DurationUnit, value: number): number {
  const v = Number(value);
  if (!Number.isFinite(v) || v <= 0) return 0;
  if (unit === "hourly") return Math.round(v * 60);
  if (unit === "daily") return Math.round(v * 24 * 60);
  return Math.round(v * 7 * 24 * 60);
}

export function HomeBookList({ books }: { books: Book[] }) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const availableBooks = useMemo(
    () => books.filter((b) => (b.stock ?? 0) > 0),
    [books]
  );

  const [openBook, setOpenBook] = useState<Book | null>(null);
  const [durationUnit, setDurationUnit] = useState<DurationUnit>("hourly");
  const [durationValue, setDurationValue] = useState<number>(0.5);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  async function submitBorrow() {
    if (!openBook) return;
    setModalError(null);

    const durationMinutes = toDurationMinutes(durationUnit, durationValue);
    if (!durationMinutes || durationMinutes < 30) {
      setModalError("Durasi sewa minimal 30 menit.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/rentals/borrow", {
        bookId: openBook.id,
        durationMinutes,
      });
      setOpenBook(null);
    } catch (err: any) {
      setModalError(err?.response?.data?.message ?? "Gagal mengajukan sewa");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {availableBooks.length === 0 ? (
        <p className="text-sm text-black/60">Belum ada buku tersedia.</p>
      ) : (
        <div className="space-y-3">
          {availableBooks.map((book) => (
            <div
              key={book.id}
              role="button"
              tabIndex={0}
              className="rounded-lg border border-black/10 bg-white p-4 cursor-pointer"
              onClick={() => router.push(`/books/${book.id}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter") router.push(`/books/${book.id}`);
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-md border border-black/10 flex items-center justify-center shrink-0">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{book.title}</p>
                    <p className="text-xs text-black/60">{book.author}</p>
                    <p className="text-xs text-black/60">{book.category}</p>
                  </div>
                </div>

                <Button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setModalError(null);
                    setDurationUnit("hourly");
                    setDurationValue(0.5);
                    setOpenBook(book);
                  }}
                >
                  Pinjam
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openBook ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close"
            onClick={() => setOpenBook(null)}
          />

          <div className="relative mx-auto mt-24 max-w-md px-4">
            <Card>
              <CardHeader>
                <CardTitle>Pinjam Buku</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm font-medium">{openBook.title}</p>
                  <p className="text-xs text-black/60">
                    {openBook.author} · {openBook.category}
                  </p>
                </div>

                {modalError ? (
                  <p className="text-sm text-red-600">{modalError}</p>
                ) : null}

                {isAuthenticated ? (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-sm">Durasi sewa</label>
                      <div className="flex gap-2">
                        <input
                          className="h-10 w-32 rounded-md border border-black/10 bg-white px-3 text-sm"
                          type="number"
                          min={durationUnit === "hourly" ? 0.5 : 1}
                          step={durationUnit === "hourly" ? 0.5 : 1}
                          value={durationValue}
                          onChange={(e) =>
                            setDurationValue(Number(e.target.value))
                          }
                        />
                        <select
                          className="h-10 flex-1 rounded-md border border-black/10 bg-white px-3 text-sm"
                          value={durationUnit}
                          onChange={(e) =>
                            setDurationUnit(e.target.value as DurationUnit)
                          }
                        >
                          <option value="hourly">Hourly</option>
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setOpenBook(null)}
                        disabled={submitting}
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        onClick={submitBorrow}
                        disabled={submitting}
                      >
                        Pinjam
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-black/70">
                      Untuk sewa harus terdaftar sebagai member
                    </p>
                    <div className="flex gap-2">
                      <Link href="/login">
                        <Button>Login</Button>
                      </Link>
                      <Link href="/register">
                        <Button variant="outline">Register</Button>
                      </Link>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
