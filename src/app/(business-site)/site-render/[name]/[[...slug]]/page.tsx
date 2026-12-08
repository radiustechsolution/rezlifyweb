import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { renderOrderLookup, renderProduct, renderTemplate } from "@/components/site-templates";
import { findPage, getPublishedProducts, getPublishedSite } from "@/lib/server/sites";

/**
 * A business website. Visitors reach it at name.rezlify.com: src/proxy.ts maps that onto this route.
 * (Locally there are no subdomains, so open /site-render/{name} to try one.)
 */

type Props = { params: Promise<{ name: string; slug?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name, slug } = await params;
  const found = await getPublishedSite(name);
  if (found.kind !== "site") return { title: { absolute: "Rezlify" }, robots: { index: false } };

  const parts = slug ?? [];
  if (parts.length === 2 && parts[0] === "shop" && parts[1] === "order") return { title: { absolute: `Your order · ${found.site.title}` }, robots: { index: false } };
  if (parts.length === 2 && parts[0] === "shop") {
    const product = (await getPublishedProducts(name)).find((p) => p.slug === parts[1]);
    if (!product) return { title: { absolute: found.site.title }, robots: { index: false } };
    const description = product.description?.slice(0, 160) || `${product.name} from ${found.site.title}`;
    return {
      title: { absolute: `${product.name} · ${found.site.title}` },
      description,
      alternates: { canonical: `https://${found.site.name}.rezlify.com/shop/${product.slug}` },
      openGraph: { type: "website", siteName: found.site.title, title: product.name, description, images: product.photos[0] ? [product.photos[0].url] : undefined },
    };
  }

  const page = parts.length <= 1 ? findPage(found.site, parts.join("/")) : null;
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

  const parts = slug ?? [];
  if (parts.length === 2 && parts[0] === "shop" && parts[1] === "order") return renderOrderLookup(found.site);
  if (parts.length === 2 && parts[0] === "shop") {
    const product = (await getPublishedProducts(name)).find((p) => p.slug === parts[1]);
    if (!product) notFound();
    return renderProduct(found.site, product);
  }

  const page = parts.length <= 1 ? findPage(found.site, parts.join("/")) : null;
  if (!page) notFound();

  // A shop's footer links to "Check an order" on every page, so any site that sells products loads them.
  const sells = found.site.pages.some((p) => p.sections.some((s) => s.type === "products"));
  const site = sells ? { ...found.site, products: await getPublishedProducts(name) } : found.site;
  return renderTemplate(site, page);
}
