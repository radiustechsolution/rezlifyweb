import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BookReader } from "@/components/website/book/BookReader";
import { API_URL, clientIp } from "@/lib/server/laravel";

type Props = { params: Promise<{ token: string }> };

const valid = (t: string) => /^[a-z0-9]{10}$/.test(t);

/** The link preview (WhatsApp, Facebook) shows the book's title, author and cover. Search engines are asked to leave it alone. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const base: Metadata = { title: "Read a book", robots: { index: false, follow: false } };
  if (!valid(token)) return base;
  try {
    const h = await headers();
    const ip = clientIp(h);
    const send: Record<string, string> = { Accept: "application/json" };
    if (ip && process.env.API_PROXY_KEY) {
      send["X-Client-IP"] = ip;
      send["X-Proxy-Key"] = process.env.API_PROXY_KEY;
    }
    const res = await fetch(`${API_URL}/public/books/${token}`, { headers: send, cache: "no-store" });
    if (!res.ok) return base;
    const d = (await res.json())?.data as { title: string; author: string | null; has_cover: boolean; updated_at: string } | undefined;
    if (!d) return base;
    const text = d.author ? `A book by ${d.author}` : "A sermon book";
    return {
      title: d.title,
      description: text,
      robots: { index: false, follow: false },
      openGraph: {
        title: d.title,
        description: text,
        type: "book",
        images: d.has_cover ? [{ url: `/api/read/${token}/cover?v=${encodeURIComponent(d.updated_at)}`, width: 1200, height: 1800 }] : undefined,
      },
    };
  } catch {
    return base;
  }
}

export default async function ReadPage({ params }: Props) {
  const { token } = await params;
  if (!valid(token)) notFound();
  return <BookReader token={token} />;
}
