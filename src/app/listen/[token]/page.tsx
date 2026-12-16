import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListenPage } from "@/components/website/audio/ListenPage";
import { API_URL } from "@/lib/server/laravel";

type Props = { params: Promise<{ token: string }> };
type Shared = { title: string; seconds: number | null; url: string };

async function load(token: string): Promise<Shared | null> {
  if (!/^[a-z0-9]{10}$/.test(token)) return null;
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (process.env.API_PROXY_KEY) headers["X-Proxy-Key"] = process.env.API_PROXY_KEY;
    const res = await fetch(`${API_URL}/public/audio/${token}`, { headers, cache: "no-store" });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: Shared };
    return body.data?.url ? body.data : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const audio = await load(token);
  if (!audio) return { title: "Recording not found", robots: { index: false, follow: false } };
  const description = "Listen to this recording.";
  return { title: audio.title, description, robots: { index: false, follow: false }, openGraph: { title: audio.title, description, type: "website" }, twitter: { card: "summary", title: audio.title, description } };
}

export default async function Listen({ params }: Props) {
  const { token } = await params;
  const audio = await load(token);
  if (!audio) notFound();
  return <ListenPage token={token} title={audio.title} seconds={audio.seconds} url={audio.url} />;
}
