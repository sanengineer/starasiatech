import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Book } from "@/lib/types";
import { BookOpen } from "lucide-react";
import { HomeBookList } from "@/components/HomeBookList";
import { HomeAuthActions } from "@/components/HomeAuthActions";
import { HomeIntroText } from "@/components/HomeIntroText";

export const dynamic = "force-dynamic";

async function loadBooks(): Promise<Book[]> {
  // When running in Docker, server-side requests must use the internal service DNS name,
  // not localhost.
  const baseURL =
    process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!baseURL) return [];
  const url = `${baseURL.replace(/\/$/, "")}/books`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    return (await res.json()) as Book[];
  } catch {
    return [];
  }
}

export default async function Home() {
  const books = await loadBooks();

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Starasia Book Rental
                </CardTitle>
                <HomeAuthActions />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <HomeIntroText />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Daftar Buku</CardTitle>
            </CardHeader>
            <CardContent>
              <HomeBookList books={books} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
