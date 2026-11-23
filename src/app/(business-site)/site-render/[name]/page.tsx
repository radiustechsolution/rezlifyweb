import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PreviewBar } from "@/components/sites/PreviewBar";
import { SitePage } from "@/components/sites/SitePage";
import { getShopPage } from "@/lib/server/shops";
import { getSite, getSiteStore, siteBase, siteIcons, sitePath } from "@/lib/server/sites";
import { site as rezlify } from "@/lib/site";

/**
 * A business webpage. Visitors reach it at name.rezlify.com: src/proxy.ts maps that onto this route.
 * (Locally there are no subdomains, so open /site-render/{name} to try one.)
 */

type Props = { params: Promise<{ name: string }>; searchParams: Promise<{ preview?: string }> };

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { name } = await params;
  const { preview } = await searchParams;
  const found = await getSite(name, preview ?? null);
  if (found.kind !== "page") return { title: { absolute: "Rezlify" }, robots: { index: false } };

  const { content, shop } = found.site;
  const title = content.seo.title?.trim() || (content.headline?.trim() ? `${shop.name}: ${content.headline}` : shop.name);
  const description = content.seo.description?.trim() || content.about?.trim().slice(0, 160) || `${shop.name} on Rezlify`;
  const url = found.site.customDomain ? `https://${found.site.customDomain}` : `https://${found.site.name}.${SITES_DOMAIN}`;
  const image = content.heroPhotoUrl ?? shop.logoUrl ?? undefined;

  return {
    title: { absolute: title },
    description,
    icons: siteIcons(found.site),
    alternates: { canonical: url },
    // Drafts are never listed on Google.
    robots: found.site.mode === "preview" ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: "website", url, siteName: shop.name, title, description, images: image ? [{ url: image }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default async function BusinessSite({ params, searchParams }: Props) {
  const { name } = await params;
  const { preview } = await searchParams;
  const found = await getSite(name, preview ?? null);

  // Renamed: send people to the new address.
  if (found.kind === "moved") redirect(`https://${found.to}.${SITES_DOMAIN}`);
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

  const s = found.site;
  const isStore = s.content.type === "store";
  const [page, store, base] = await Promise.all([getShopPage(s.shop.slug), isStore ? getSiteStore(s.name, preview ?? null) : null, siteBase(s.name, s.customDomain)]);
  const shopPage = page && page !== "missing" ? page : null;

  return (
    <>
      {s.mode === "preview" ? <PreviewBar who={s.reviewing ? "review" : preview ? "shared" : "owner"} isLive={s.isLive} builderUrl={`${rezlify.url}/account/website`} expiresAt={s.previewExpiresAt ?? null} /> : null}
      <SitePage content={s.content} site={s} page={shopPage} rezlify={rezlify.url} store={store} productsHref={isStore ? sitePath(base, "/products", preview ?? null) : null} workHref={sitePath(base, "/work/{id}", preview ?? null)} homeHref={sitePath(base, "", preview ?? null)} productHref={sitePath(base, "/p/{slug}", preview ?? null)} pageHref={sitePath(base, "/{page}", preview ?? null)} />
    </>
  );
}
