import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { renderBook, renderOrderLookup, renderCategory, renderProduct, renderTemplate } from "@/components/site-templates";
import { findShelfBook } from "@/components/site-templates/hearth/shelfFind";
import { safeUrl } from "@/components/site-templates/anchor/helpers";
import { categorySlug, findCategory } from "@/components/site-templates/anchor/helpers";
import { publishedSource, withCategory, withProduct, withStoreData } from "@/lib/server/store-data";
import { findPage, getPublishedProduct, getPublishedSite } from "@/lib/server/sites";
import { siteOrigin } from "@/lib/server/site-seo";

/**
 * A business website. Visitors reach it at name.rezlify.com: src/proxy.ts maps that onto this route.
 * (Locally there are no subdomains, so open /site-render/{name} to try one.)
 */

type Props = { params: Promise<{ name: string; slug?: string[] }> };

/** The same page at the website's new address, keeping what came after the "?" (an order's code, a chosen service). */
function movedTo(to: string, slug: string[] | undefined, query: Record<string, string | string[] | undefined>): string {
  const path = slug?.length ? `/${slug.map(encodeURIComponent).join("/")}` : "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) for (const one of [value].flat()) if (one !== undefined) search.append(key, one);

  return `${siteOrigin(to)}${path}${search.size ? `?${search}` : ""}`;
}

async function pageMetadata({ params }: Props): Promise<Metadata> {
  const { name, slug } = await params;
  const found = await getPublishedSite(name);
  if (found.kind !== "site") return { title: { absolute: found.kind === "paused" ? found.title : "Rezlify" }, robots: { index: false } };

  const parts = slug ?? [];
  if (parts.length === 2 && parts[0] === "shop" && parts[1] === "order") return { title: { absolute: `Your order · ${found.site.title}` }, robots: { index: false } };
  if (parts.length === 2 && parts[0] === "shop") {
    const product = await getPublishedProduct(name, parts[1]);
    if (!product) return { title: { absolute: found.site.title }, robots: { index: false } };
    const description = product.description?.slice(0, 160) || `${product.name} from ${found.site.title}`;
    return {
      title: { absolute: `${product.name} · ${found.site.title}` },
      description,
      alternates: { canonical: `https://${found.site.name}.rezlify.com/shop/${product.slug}` },
      openGraph: { type: "website", siteName: found.site.title, title: product.name, description, images: product.photos[0] ? [product.photos[0].url] : [`/site-share/${found.site.name}`] },
    };
  }

  if (parts.length === 2 && parts[0] === "book") {
    const hit = findShelfBook(found.site, parts[1]);
    if (!hit) return { title: { absolute: found.site.title }, robots: { index: false } };
    const description = (hit.book.text ?? "").trim().slice(0, 160) || `${hit.book.title} from ${found.site.title}`;
    const cover = safeUrl(hit.book.photo);
    return {
      title: { absolute: `${hit.book.title} · ${found.site.title}` },
      description,
      alternates: { canonical: `https://${found.site.name}.rezlify.com/book/${hit.slug}` },
      openGraph: { type: "website", siteName: found.site.title, title: hit.book.title ?? found.site.title, description, images: cover ? [cover] : [`/site-share/${found.site.name}`] },
    };
  }

  if (parts.length === 2 && parts[0] === "category") {
    const slice = await publishedSource(name)({ limit: 1 });
    const real = findCategory({ productCategories: slice?.categories }, parts[1]);
    if (!real) return { title: { absolute: found.site.title }, robots: { index: false } };
    return { title: { absolute: `${real} · ${found.site.title}` }, description: `${real} from ${found.site.title}`, alternates: { canonical: `https://${found.site.name}.rezlify.com/category/${categorySlug(real)}` }, openGraph: { type: "website", siteName: found.site.title, title: `${real} · ${found.site.title}`, images: [{ url: `/site-share/${found.site.name}`, width: 1200, height: 630 }] } };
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
    openGraph: { type: "website", siteName: site.title, title, description, url: `https://${site.name}.rezlify.com${page.slug ? `/${page.slug}` : ""}`, images: [{ url: `/site-share/${site.name}`, width: 1200, height: 630, alt: site.title }] },
    twitter: { card: "summary_large_image", title, description, images: [`/site-share/${site.name}`] },
  };
}

/** Every page of a website: its own metadata, and the little icon in the browser tab: the icon the owner chose, else the website's logo (until it has either, the Rezlify icon from the root layout shows). */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const meta = await pageMetadata(props);
  const { name } = await props.params;
  const found = await getPublishedSite(name);
  const logo = found.kind === "site" ? found.site.faviconPath || found.site.logoPath : null;
  if (!logo) return meta;
  return { ...meta, icons: { icon: [{ url: logo }], shortcut: [{ url: logo }], apple: [{ url: logo }] } };
}

export default async function BusinessSite({ params, searchParams }: Props & { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { name, slug } = await params;
  const found = await getPublishedSite(name);

  if (found.kind === "missing") notFound();
  // The website changed its address: the same page, at the new one. Temporary, as an owner can change back.
  if (found.kind === "moved") redirect(movedTo(found.to, slug, await searchParams));
  if (found.kind === "paused") {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div className="max-w-sm">
          <p className="text-xl font-extrabold">{found.title}</p>
          <p className="mt-2 text-base font-semibold">This website is paused</p>
          <p className="mt-1 text-sm text-muted">It isn&apos;t available right now. Please check back later.</p>
          <a href="https://studio.rezlify.com/login" className="mt-6 inline-block text-[13px] text-muted underline">Is this your website? Sign in</a>
        </div>
      </main>
    );
  }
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
    const view = await withProduct(found.site, publishedSource(name), parts[1]);
    if (!view) notFound();
    return renderProduct(view.site, view.product);
  }

  if (parts.length === 2 && parts[0] === "book") {
    if (!findShelfBook(found.site, parts[1])) notFound();
    return renderBook(found.site, parts[1]);
  }

  if (parts.length === 2 && parts[0] === "category") {
    const view = await withCategory(found.site, publishedSource(name), parts[1], findCategory);
    if (!view) notFound();
    return renderCategory(view.site, view.name, view.total);
  }

  const page = parts.length <= 1 ? findPage(found.site, parts.join("/")) : null;
  if (!page) notFound();

  // A shop's footer links to "Check an order" on every page, so any site that sells products loads them.
  const sells = found.site.pages.some((p) => p.sections.some((s) => s.type === "products" || s.type === "sale"));
  const site = sells ? await withStoreData(found.site, publishedSource(name), found.site.templateKey === "swift" ? 300 : 60) : found.site;
  // The shop data may have left empty shop parts off, so the page is read again from what it gave back.
  return renderTemplate(site, findPage(site, page.slug) ?? page);
}
