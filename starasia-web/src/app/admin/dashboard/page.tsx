"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Book, PublicUser, Rental } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BookFormState {
  id?: string;
  title: string;
  author: string;
  category: string;
  stock: number;
  content: string;
}

interface UserFormState {
  name: string;
  email: string;
  password: string;
  role: "ADMIN" | "USER";
}

function badgeForRental(status: Rental["status"]) {
  if (status === "REQUESTED")
    return { text: "Menunggu", variant: "outline" as const };
  if (status === "BORROWED")
    return { text: "Aktif", variant: "default" as const };
  if (status === "OVERDUE")
    return { text: "Telat", variant: "outline" as const };
  if (status === "REJECTED")
    return { text: "Ditolak", variant: "outline" as const };
  return { text: "Selesai", variant: "outline" as const };
}

function formatDuration(minutes?: number | null): string | null {
  if (!minutes || minutes <= 0) return null;
  const minsPerWeek = 7 * 24 * 60;
  const minsPerDay = 24 * 60;
  if (minutes % minsPerWeek === 0) return `${minutes / minsPerWeek} weeks`;
  if (minutes % minsPerDay === 0) return `${minutes / minsPerDay} days`;
  return `${minutes / 60} hours`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, token, logout } = useAuth();

  const [books, setBooks] = useState<Book[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);

  const [form, setForm] = useState<BookFormState>({
    title: "",
    author: "",
    category: "",
    stock: 0,
    content: "",
  });

  const [userForm, setUserForm] = useState<UserFormState>({
    name: "",
    email: "",
    password: "",
    role: "USER",
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState<string>("");
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = useMemo(
    () => Boolean(user && token && user.role === "ADMIN"),
    [token, user]
  );

  useEffect(() => {
    if (!user || !token) router.replace("/login");
    else if (user.role !== "ADMIN") router.replace("/dashboard");
  }, [router, token, user]);

  async function load() {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const [booksResp, usersResp, rentalsResp] = await Promise.all([
        api.get<Book[]>("/books"),
        api.get<PublicUser[]>("/users"),
        api.get<Rental[]>("/rentals"),
      ]);
      setBooks(booksResp.data);
      setUsers(usersResp.data);
      setRentals(rentalsResp.data);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal memuat data admin");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isAdmin) return;
    load();
  }, [isAdmin]);

  async function startEdit(b: Book) {
    setForm({
      id: b.id,
      title: b.title,
      author: b.author,
      category: b.category,
      stock: b.stock,
      content: "",
    });

    try {
      const resp = await api.get<{ content: string }>(`/books/${b.id}/content`);
      setForm((prev) => ({
        ...prev,
        id: b.id,
        content: resp.data.content ?? "",
      }));
    } catch (err: any) {
      setError(
        err?.response?.data?.message ?? "Gagal memuat content untuk edit"
      );
    }
  }

  function resetForm() {
    setForm({ title: "", author: "", category: "", stock: 0, content: "" });
  }

  function resetUserForm() {
    setUserForm({ name: "", email: "", password: "", role: "USER" });
  }

  async function saveBook(e: FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const payload = {
        title: form.title,
        author: form.author,
        category: form.category,
        stock: Number(form.stock),
        content: form.content,
      };

      if (form.id) {
        await api.put(`/books/${form.id}`, payload);
      } else {
        await api.post(`/books`, payload);
      }

      resetForm();
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal menyimpan buku");
    }
  }

  async function removeBook(id: string) {
    setError(null);
    try {
      await api.delete(`/books/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal hapus buku");
    }
  }

  async function createUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    try {
      const payload = {
        name: userForm.name,
        email: userForm.email,
        password: userForm.password,
        role: userForm.role,
      };
      await api.post("/users", payload);
      resetUserForm();
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal membuat user");
    }
  }

  async function approveRental(id: string) {
    setError(null);
    setNotice(null);
    try {
      await api.post(`/rentals/approve/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal approve permintaan");
    }
  }

  async function rejectRental(id: string) {
    setError(null);
    setNotice(null);
    try {
      await api.post(`/rentals/reject/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal reject permintaan");
    }
  }

  async function returnRental(id: string) {
    setError(null);
    setNotice(null);
    try {
      await api.post(`/rentals/return/${id}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Gagal update pengembalian");
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Admin Dashboard</h1>
            <p className="text-sm text-black/70">
              Kelola buku, user, dan transaksi
            </p>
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

        {notice ? <p className="text-sm text-black/70">{notice}</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{form.id ? "Edit Buku" : "Tambah Buku"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveBook} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-sm">Judul</label>
                  <Input
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm">Penulis</label>
                  <Input
                    value={form.author}
                    onChange={(e) =>
                      setForm({ ...form, author: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm">Kategori</label>
                  <Input
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm">Stok</label>
                  <Input
                    type="number"
                    min={0}
                    value={String(form.stock)}
                    onChange={(e) =>
                      setForm({ ...form, stock: Number(e.target.value) })
                    }
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm">Content</label>
                  <textarea
                    className="min-h-32 w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm"
                    value={form.content}
                    onChange={(e) =>
                      setForm({ ...form, content: e.target.value })
                    }
                    placeholder="Isi konten buku..."
                  />
                  <p className="text-xs text-black/60">
                    Konten hanya bisa diakses saat buku masih dalam durasi sewa.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button type="submit">Simpan</Button>
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Reset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Master Buku</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-black/70">Loading...</p>
              ) : (
                <div className="space-y-2">
                  {books.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-md border border-black/10 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{b.title}</p>
                        <p className="text-xs text-black/70">
                          {b.author} • {b.category} • Stok: {b.stock}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => startEdit(b)}>
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => removeBook(b.id)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Tambah User</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createUser} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-sm">Nama</label>
                  <Input
                    value={userForm.name}
                    onChange={(e) =>
                      setUserForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm">Email</label>
                  <Input
                    type="email"
                    value={userForm.email}
                    onChange={(e) =>
                      setUserForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm">Password</label>
                  <Input
                    type="password"
                    value={userForm.password}
                    onChange={(e) =>
                      setUserForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    required
                  />
                  <p className="text-xs text-black/60">Min 6 karakter.</p>
                </div>
                <div className="space-y-1">
                  <label className="text-sm">Role</label>
                  <select
                    className="h-10 w-full rounded-md border border-black/10 bg-white px-3 text-sm"
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm((prev) => ({
                        ...prev,
                        role: e.target.value as "ADMIN" | "USER",
                      }))
                    }
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <Button type="submit">Buat</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetUserForm}
                  >
                    Reset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Daftar User</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-black/70">Loading...</p>
              ) : (
                <div className="space-y-2">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-md border border-black/10 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium">{u.name}</p>
                          <p className="text-xs text-black/70">{u.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{u.role}</Badge>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setError(null);
                              setNotice(null);
                              setResetUserId(u.id);
                              setResetPassword("");
                            }}
                          >
                            Reset Password
                          </Button>
                        </div>
                      </div>

                      {resetUserId === u.id ? (
                        <form
                          className="mt-3 space-y-2"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            setError(null);
                            setNotice(null);

                            if (!resetPassword || resetPassword.length < 6) {
                              setError("Password minimal 6 karakter");
                              return;
                            }

                            setResetSubmitting(true);
                            try {
                              await api.post(`/users/${u.id}/reset-password`, {
                                password: resetPassword,
                              });
                              setNotice(
                                `Password berhasil direset untuk ${u.email}`
                              );
                              setResetUserId(null);
                              setResetPassword("");
                            } catch (err: any) {
                              setError(
                                err?.response?.data?.message ??
                                  "Gagal reset password"
                              );
                            } finally {
                              setResetSubmitting(false);
                            }
                          }}
                        >
                          <div className="space-y-1">
                            <label className="text-sm">Password Baru</label>
                            <Input
                              type="password"
                              value={resetPassword}
                              onChange={(e) => setResetPassword(e.target.value)}
                              required
                              minLength={6}
                            />
                            <p className="text-xs text-black/60">
                              Min 6 karakter.
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <Button type="submit" disabled={resetSubmitting}>
                              Simpan
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setResetUserId(null);
                                setResetPassword("");
                              }}
                              disabled={resetSubmitting}
                            >
                              Batal
                            </Button>
                          </div>
                        </form>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Transaksi Sewa</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-black/70">Loading...</p>
            ) : rentals.length === 0 ? (
              <p className="text-sm text-black/70">Belum ada transaksi.</p>
            ) : (
              <div className="space-y-2">
                {rentals.map((r) => {
                  const b = badgeForRental(r.status);
                  const isPending = r.status === "REQUESTED";
                  const canReturn =
                    (r.status === "BORROWED" || r.status === "OVERDUE") &&
                    !r.returnedAt;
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
                          User: {r.user?.email ?? r.userId} • Dibuat:{" "}
                          {new Date(r.borrowedAt).toLocaleString()}
                          {durationText ? ` • Durasi: ${durationText}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={b.variant}>{b.text}</Badge>
                        {isPending ? (
                          <>
                            <Button onClick={() => approveRental(r.id)}>
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => rejectRental(r.id)}
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}
                        {canReturn ? (
                          <Button onClick={() => returnRental(r.id)}>
                            Return
                          </Button>
                        ) : null}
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
