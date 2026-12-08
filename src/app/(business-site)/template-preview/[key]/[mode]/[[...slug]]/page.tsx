import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { renderTemplate } from "@/components/site-templates";
import { camelKeys } from "@/lib/camel";
import { API_URL } from "@/lib/server/laravel";
import { findPage, type PublishedSite } from "@/lib/server/sites";

/** A design shown with its starter words, so someone can look around it before choosing it. Never indexed. */
export const metadata: Metadata = { title: { absolute: "Design preview" }, robots: { index: false, follow: false } };

type Params = { key: string; mode: string; slug?: string[] };

export default async function TemplatePreview({ params }: { params: Promise<Params> }) {
  const { key, mode, slug } = await params;
  if (!/^[a-z0-9-]{2,40}$/.test(key) || (mode !== "light" && mode !== "dark")) notFound();

  let res: Response;
  try {
    res = await fetch(`${API_URL}/site-templates/${key}/preview?mode=${mode}`, { headers: { Accept: "application/json" }, next: { revalidate: 300 } });
  } catch {
    return <Message text="The preview is taking a break. Please try again in a moment." />;
  }
  if (res.status === 404 || res.status === 422) notFound();
  const body = res.ok ? await res.json().catch(() => null) : null;
  if (!body?.data) return <Message text="The preview is taking a break. Please try again in a moment." />;

  const site: PublishedSite = { ...camelKeys<PublishedSite>(body.data), basePath: `/template-preview/${key}/${mode}`, products: [] };
  const parts = slug ?? [];
  const page = parts.length <= 1 ? findPage(site, parts.join("/")) : null;
  if (!page) notFound();

  return renderTemplate(site, page);
}

function Message({ text }: { text: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center">
      <p className="text-sm text-muted">{text}</p>
    </main>
  );
}
