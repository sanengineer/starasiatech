"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Book, Rental } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function statusLabel(status: Rental["status"]): {
  text: string;
  variant: "default" | "outline";
} {
  if (status === "REQUESTED") return { text: "Menunggu", variant: "outline" };
  if (status === "REJECTED") return { text: "Ditolak", variant: "outline" };
  if (status === "BORROWED") return { text: "Aktif", variant: "default" };
  if (status === "OVERDUE") return { text: "Telat", variant: "outline" };
  return { text: "Selesai", variant: "outline" };
}

function formatDuration(minutes?: number | null): string | null {
  if (!minutes || minutes <= 0) return null;
  const minsPerWeek = 7 * 24 * 60;
  const minsPerDay = 24 * 60;
  if (minutes % minsPerWeek === 0) return `${minutes / minsPerWeek} weeks`;
  if (minutes % minsPerDay === 0) return `${minutes / minsPerDay} days`;
  return `${minutes / 60} hours`;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const [books, setBooks] = useState<Book[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [requests, setRequests] = useState<Rental[]>([]);
  const [durationByBookId, setDurationByBookId] = useState<
    Record<string, { unit: "hourly" | "daily" | "weekly"; value: number }>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedRentalId, setExpandedRentalId] = useState<string | null>(null);
  const [contentByRentalId, setContentByRentalId] = useState<
    Record<string, string>
  >({});
  const [contentLoadingId, setContentLoadingId] = useState<string | null>(null);
  const [contentErrorByRentalId, setContentErrorByRentalId] = useState<
    Record<string, string>
  >({});

  const isReady = Boolean(user && token);

  useEffect(() => {
    if (!isReady) router.replace("/login");
  }, [isReady, router]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [booksResp, rentalsResp, requestsResp] = await Promise.all([
        api.get<Book[]>("/books"),
        api.get<Rental[]>("/rentals/my"),
        api.get<Rental[]>("/rentals/my/requests"),
      ]);
      setBooks(booksResp.data);
      setRentals(rentalsResp.data);
      setRequests(requestsResp.data);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isReady) return;
    load();
  }, [isReady]);

  function toDurationMinutes(input: {
    unit: "hourly" | "daily" | "weekly";
    value: number;
  }): number {
    const v = Number(input.value);
    if (!Number.isFinite(v) || v <= 0) return 0;
    if (input.unit === "hourly") return Math.round(v * 60);
    if (input.unit === "daily") return Math.round(v * 24 * 60);
    return Math.round(v * 7 * 24 * 60);
  }

  async function borrow(bookId: string) {
    setError(null);
    try {
      const input = durationByBookId[bookId] ?? { unit: "hourly", value: 0.5 };
      const durationMinutes = toDurationMinutes(input);

      if (!durationMinutes || durationMinutes < 30) {
        setError("Durasi sewa minimal 30 menit.");
        return;
      }

      const resp = await api.post<Rental>("/rentals/borrow", {
        bookId,
        durationMinutes,
      });

      // Update request list immediately (no page reload).
      const created = resp.data;
      setRequests((prev) => {
        const alreadyInList = prev.some((r) => r.id === created.id);
        if (alreadyInList) return prev;
        return [created, ...prev];
      });

      // Best-effort revalidate request list to reflect any server-side changes.
      api
        .get<Rental[]>("/rentals/my/requests")
        .then((r) => setRequests(r.data))
        .catch(() => {
          // Ignore background refresh errors.
        });

      setError("Permintaan pinjam terkirim. Menunggu admin approve/reject.");
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal mengajukan pinjam buku");
    }
  }

  async function returnBook(rentalId: string) {
    setError(null);
    try {
      await api.post(`/rentals/return/${rentalId}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal mengembalikan buku");
    }
  }

  async function toggleContent(rental: Rental) {
    const nextId = expandedRentalId === rental.id ? null : rental.id;
    setExpandedRentalId(nextId);
    if (!nextId) return;

    // If already expired, don't fetch content; show expired UI.
    const isExpired = Boolean(
      rental.dueAt && new Date(rental.dueAt).getTime() < Date.now()
    );
    if (isExpired) return;

    if (contentByRentalId[rental.id] !== undefined) return;

    setContentLoadingId(rental.id);
    setContentErrorByRentalId((prev) => ({ ...prev, [rental.id]: "" }));
    try {
      const resp = await api.get<{ content: string }>(
        `/rentals/${rental.id}/content`
      );
      setContentByRentalId((prev) => ({
        ...prev,
        [rental.id]: resp.data.content ?? "",
      }));
    } catch (err: any) {
      setContentErrorByRentalId((prev) => ({
        ...prev,
        [rental.id]: err?.response?.data?.message ?? "Gagal memuat konten buku",
      }));
    } finally {
      setContentLoadingId(null);
    }
  }

  const greeting = useMemo(() => {
    if (!user) return "";
    return `Halo, ${user.name}`;
  }, [user]);

  const activeRentals = useMemo(
    () =>
      rentals.filter((r) => r.status === "BORROWED" || r.status === "OVERDUE"),
    [rentals]
  );

  const historyRentals = useMemo(
    () => rentals.filter((r) => r.status === "RETURNED"),
    [rentals]
  );

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Dashboard</h1>
            <p className="text-sm text-black/70">{greeting}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.push("/")}>
              Home
            </Button>
            <Button variant="ghost" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <Card>
          <CardHeader>
            <CardTitle>Daftar Buku</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-black/70">Loading...</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {books.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-md border border-black/10 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{b.title}</p>
                        <p className="text-sm text-black/70">
                          {b.author} • {b.category}
                        </p>
                        <p className="text-sm text-black/70">Stok: {b.stock}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Link
                          href={`/books/${b.id}`}
                          className="text-sm underline"
                        >
                          Detail
                        </Link>
                        <div className="flex gap-2">
                          <select
                            className="h-10 flex-1 rounded-md border border-black/10 bg-white px-3 text-sm"
                            value={durationByBookId[b.id]?.unit ?? "hourly"}
                            onChange={(e) =>
                              setDurationByBookId((prev) => ({
                                ...prev,
                                [b.id]: {
                                  unit: e.target.value as
                                    | "hourly"
                                    | "daily"
                                    | "weekly",
                                  value: prev[b.id]?.value ?? 0.5,
                                },
                              }))
                            }
                          >
                            <option value="hourly">Hourly</option>
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                          </select>
                          <input
                            className="h-10 w-28 rounded-md border border-black/10 bg-white px-3 text-sm"
                            type="number"
                            min={0.5}
                            step={
                              durationByBookId[b.id]?.unit === "hourly"
                                ? 0.5
                                : 1
                            }
                            value={durationByBookId[b.id]?.value ?? 0.5}
                            onChange={(e) =>
                              setDurationByBookId((prev) => ({
                                ...prev,
                                [b.id]: {
                                  unit: prev[b.id]?.unit ?? "hourly",
                                  value: Number(e.target.value),
                                },
                              }))
                            }
                          />
                        </div>
                        <Button
                          disabled={b.stock <= 0}
                          onClick={() => borrow(b.id)}
                        >
                          Pinjam
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Permintaan Pinjam Saya</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-black/70">Loading...</p>
            ) : requests.length === 0 ? (
              <p className="text-sm text-black/70">
                Belum ada permintaan pinjam.
              </p>
            ) : (
              <div className="space-y-2">
                {requests.map((r) => {
                  const badge = statusLabel(r.status);
                  const minutes = r.requestedDurationMinutes;
                  const durationText = formatDuration(minutes);
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-md border border-black/10 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {r.book?.title ?? r.bookId}
                        </p>
                        <p className="text-xs text-black/70">
                          Diajukan: {new Date(r.borrowedAt).toLocaleString()}
                          {durationText ? ` • Durasi: ${durationText}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={badge.variant}>{badge.text}</Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Buku Yang Dipinjam</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-black/70">Loading...</p>
            ) : activeRentals.length === 0 ? (
              <p className="text-sm text-black/70">
                Tidak ada buku yang sedang dipinjam.
              </p>
            ) : (
              <div className="space-y-2">
                {activeRentals.map((r) => {
                  const badge = statusLabel(r.status);
                  const canReturn =
                    (r.status === "BORROWED" || r.status === "OVERDUE") &&
                    !r.returnedAt;
                  const durationText = formatDuration(
                    r.requestedDurationMinutes
                  );
                  const isExpired = Boolean(
                    r.dueAt && new Date(r.dueAt).getTime() < Date.now()
                  );
                  const isExpanded = expandedRentalId === r.id;
                  const content = contentByRentalId[r.id];
                  const contentError = contentErrorByRentalId[r.id];
                  const isContentLoading = contentLoadingId === r.id;
                  return (
                    <div
                      key={r.id}
                      className="rounded-md border border-black/10"
                    >
                      <button
                        type="button"
                        className="w-full p-3 text-left"
                        onClick={() => toggleContent(r)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">
                              {r.book?.title ?? r.bookId}
                            </p>
                            <p className="text-xs text-black/70">
                              Borrowed:{" "}
                              {new Date(r.borrowedAt).toLocaleString()}{" "}
                              {r.dueAt
                                ? `• Due: ${new Date(r.dueAt).toLocaleString()}`
                                : ""}
                              {durationText ? ` • Durasi: ${durationText}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={badge.variant}>{badge.text}</Badge>
                          </div>
                        </div>
                      </button>

                      {isExpanded ? (
                        <div className="border-t border-black/10 p-3 space-y-2">
                          {isExpired ? (
                            <>
                              <p className="text-sm text-black/70">
                                Durasi sudah habis, harap di kembalikan.
                              </p>
                              {canReturn ? (
                                <Button onClick={() => returnBook(r.id)}>
                                  Kembalikan
                                </Button>
                              ) : null}
                            </>
                          ) : isContentLoading ? (
                            <p className="text-sm text-black/70">
                              Memuat konten...
                            </p>
                          ) : contentError ? (
                            <>
                              <p className="text-sm text-red-600">
                                {contentError}
                              </p>
                              {canReturn ? (
                                <Button onClick={() => returnBook(r.id)}>
                                  Kembalikan
                                </Button>
                              ) : null}
                            </>
                          ) : (
                            <>
                              <div className="whitespace-pre-wrap text-sm">
                                {content && content.length > 0
                                  ? content
                                  : "(Konten buku kosong)"}
                              </div>
                              {canReturn ? (
                                <Button onClick={() => returnBook(r.id)}>
                                  Kembalikan
                                </Button>
                              ) : null}
                            </>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Riwayat Sewa Saya</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-black/70">Loading...</p>
            ) : historyRentals.length === 0 ? (
              <p className="text-sm text-black/70">Belum ada transaksi.</p>
            ) : (
              <div className="space-y-2">
                {historyRentals.map((r) => {
                  const badge = statusLabel(r.status);
                  const durationText = formatDuration(
                    r.requestedDurationMinutes
                  );
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-md border border-black/10 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {r.book?.title ?? r.bookId}
                        </p>
                        <p className="text-xs text-black/70">
                          Borrowed: {new Date(r.borrowedAt).toLocaleString()}{" "}
                          {r.dueAt
                            ? `• Due: ${new Date(r.dueAt).toLocaleString()}`
                            : ""}
                          {durationText ? ` • Durasi: ${durationText}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={badge.variant}>{badge.text}</Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
