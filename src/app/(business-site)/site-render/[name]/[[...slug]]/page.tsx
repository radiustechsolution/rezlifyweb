import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { renderTemplate } from "@/components/site-templates";
import { findPage, getPublishedSite } from "@/lib/server/sites";

/**
 * A business website. Visitors reach it at name.rezlify.com: src/proxy.ts maps that onto this route.
 * (Locally there are no subdomains, so open /site-render/{name} to try one.)
 */

type Props = { params: Promise<{ name: string; slug?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name, slug } = await params;
  const found = await getPublishedSite(name);
  if (found.kind !== "site") return { title: { absolute: "Rezlify" }, robots: { index: false } };

  const page = findPage(found.site, (slug ?? []).join("/"));
  if (!page) return { title: { absolute: found.site.title }, robots: { index: false } };

  const { site } = found;
  const title = page.seoTitle?.trim() || (page.key === "home" ? site.title : `${page.title} · ${site.title}`);
  const description = page.seoDescription?.trim() || site.tagline || `${site.title} on Rezlify`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `https://${site.name}.rezlify.com${page.slug ? `/${page.slug}` : ""}` },
    openGraph: { type: "website", siteName: site.title, title, description },
  };
}

export default async function BusinessSite({ params }: Props) {
  const { name, slug } = await params;
  const found = await getPublishedSite(name);

  if (found.kind === "missing") notFound();
  if (found.kind === "down") {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div>
          <p className="text-lg font-extrabold">This page is taking a break</p>
          <p className="mt-1 text-sm text-muted">Please try again in a minute.</p>
        </div>
      </main>
    );
  }

  const page = findPage(found.site, (slug ?? []).join("/"));
  if (!page) notFound();

  return renderTemplate(found.site, page);
}
