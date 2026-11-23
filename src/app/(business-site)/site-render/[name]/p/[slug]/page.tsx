import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PreviewBar } from "@/components/sites/PreviewBar";
import { SitePage } from "@/components/sites/SitePage";
import { getShopPage } from "@/lib/server/shops";
import { getSite, getSiteProduct, getSiteStore, siteBase, siteIcons, sitePath } from "@/lib/server/sites";
import { site as rezlify } from "@/lib/site";

/**
 * One product on a store: name.rezlify.com/p/{slug}-{id} (src/proxy.ts maps it here).
 * Gallery, price, Add to bag, Buy it now, details, and more from the same store.
 */

type Props = { params: Promise<{ name: string; slug: string }>; searchParams: Promise<{ preview?: string }> };

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";
const idFrom = (slug: string) => slug.slice(-26);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { name, slug } = await params;
  const { preview } = await searchParams;
  const found = await getSite(name, preview ?? null);
  if (found.kind !== "page") return { title: { absolute: "Rezlify" }, robots: { index: false } };
  const product = await getSiteProduct(found.site.name, preview ?? null, idFrom(slug));
  if (!product || product === "missing") return { title: { absolute: found.site.shop.name }, icons: siteIcons(found.site), robots: { index: false } };

  const l = product.data;
  const shop = found.site.shop;
  const title = `${l.title} · ${shop.name}`;
  const description = l.description?.trim().slice(0, 160) || `${l.title}, from ${shop.name}.`;
  const origin = found.site.customDomain ? `https://${found.site.customDomain}` : `https://${found.site.name}.${SITES_DOMAIN}`;
  const url = `${origin}/p/${l.slug}-${l.id}`;
  const image = l.photos[0]?.url ?? l.photo?.url ?? undefined;

  return {
    title: { absolute: title },
    description,
    icons: siteIcons(found.site),
    alternates: { canonical: url },
    robots: found.site.mode === "preview" ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: "website", url, siteName: shop.name, title, description, images: image ? [{ url: image }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default async function StoreProductPage({ params, searchParams }: Props) {
  const { name, slug } = await params;
  const { preview: rawPreview } = await searchParams;
  const preview = rawPreview ?? null;
  const found = await getSite(name, preview);

  if (found.kind === "moved") redirect(`https://${found.to}.${SITES_DOMAIN}/p/${slug}`);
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
  const base = await siteBase(s.name, s.customDomain);
  const home = sitePath(base, "", preview);
  if (s.content.type !== "store") redirect(home);

  const [product, page, store] = await Promise.all([getSiteProduct(s.name, preview, idFrom(slug)), getShopPage(s.shop.slug), getSiteStore(s.name, preview)]);
  if (product === "missing") notFound();
  if (!product) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div>
          <p className="text-lg font-extrabold">We couldn&apos;t load this product</p>
          <p className="mt-1 text-sm text-muted">Please try again in a minute.</p>
        </div>
      </main>
    );
  }
  // An old or shortened link: send people to the product's own address.
  if (slug !== `${product.data.slug}-${product.data.id}`) redirect(sitePath(base, `/p/${product.data.slug}-${product.data.id}`, preview));

  const l = product.data;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: l.title,
    image: l.photos.map((p) => p.url).filter(Boolean),
    description: l.description,
    brand: l.brand ? { "@type": "Brand", name: l.brand } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: Math.round(l.price / 100),
      availability: product.soldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      seller: { "@type": "Organization", name: s.shop.name },
    },
  };

  return (
    <>
      {s.mode === "preview" ? <PreviewBar who={s.reviewing ? "review" : preview ? "shared" : "owner"} isLive={s.isLive} builderUrl={`${rezlify.url}/account/website`} expiresAt={s.previewExpiresAt ?? null} /> : null}
      {s.mode === "live" ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /> : null}
      <SitePage
        content={s.content}
        site={s}
        page={page && page !== "missing" ? page : null}
        rezlify={rezlify.url}
        store={store}
        productsHref={sitePath(base, "/products", preview)}
        productHref={sitePath(base, "/p/{slug}", preview)}
        pageHref={sitePath(base, "/{page}", preview)}
        homeHref={home}
        product={product}
      />
    </>
  );
}
