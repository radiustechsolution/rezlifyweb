import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PreviewBar } from "@/components/sites/PreviewBar";
import { SitePage } from "@/components/sites/SitePage";
import { getShopPage } from "@/lib/server/shops";
import { getSite, getSiteProducts, siteBase, siteIcons, sitePath } from "@/lib/server/sites";
import type { ProductQuery } from "@/lib/sites";
import { site as rezlify } from "@/lib/site";

/**
 * A store's products page: name.rezlify.com/products (src/proxy.ts maps it here).
 * Search, a category, a sort and pages of 24. Only stores have one; other pages go home.
 */

type Search = ProductQuery & { preview?: string };
type Props = { params: Promise<{ name: string }>; searchParams: Promise<Search> };

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";

const one = (v: unknown, max = 120) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

function readQuery(sp: Search): ProductQuery {
  const page = Number(sp.page);
  return {
    q: one(sp.q, 80),
    category: one(sp.category),
    sort: ["newest", "price_asc", "price_desc", "popular", "hot"].includes(sp.sort ?? "") ? sp.sort : undefined,
    buy_now: sp.buy_now === "1" ? "1" : undefined,
    page: Number.isInteger(page) && page > 1 && page <= 500 ? String(page) : undefined,
  };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { name } = await params;
  const sp = await searchParams;
  const found = await getSite(name, one(sp.preview) ?? null);
  if (found.kind !== "page") return { title: { absolute: "Rezlify" }, robots: { index: false } };

  const shop = found.site.shop;
  const title = `All products · ${shop.name}`;
  const description = `Shop ${shop.name}${shop.place ? ` in ${shop.place}` : ""}. Pay safely through Rezlify.`;
  const url = `${found.site.customDomain ? `https://${found.site.customDomain}` : `https://${found.site.name}.${SITES_DOMAIN}`}/products`;
  const filtered = Boolean(sp.q || sp.category || sp.page || sp.sort || sp.buy_now);

  return {
    title: { absolute: title },
    description,
    icons: siteIcons(found.site),
    alternates: { canonical: url },
    robots: found.site.mode === "preview" ? { index: false, follow: false } : { index: !filtered, follow: true },
    openGraph: { type: "website", url, siteName: shop.name, title, description },
  };
}

export default async function SiteProducts({ params, searchParams }: Props) {
  const { name } = await params;
  const sp = await searchParams;
  const preview = one(sp.preview) ?? null;
  const found = await getSite(name, preview);

  if (found.kind === "moved") redirect(`https://${found.to}.${SITES_DOMAIN}/products`);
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

  const query = readQuery(sp);
  const [page, result] = await Promise.all([getShopPage(s.shop.slug), getSiteProducts(s.name, preview, query)]);
  const shopPage = page && page !== "missing" ? page : null;

  return (
    <>
      {s.mode === "preview" ? <PreviewBar who={s.reviewing ? "review" : preview ? "shared" : "owner"} isLive={s.isLive} builderUrl={`${rezlify.url}/account/website`} expiresAt={s.previewExpiresAt ?? null} /> : null}
      <SitePage
        content={s.content}
        site={s}
        page={shopPage}
        rezlify={rezlify.url}
        productsHref={sitePath(base, "/products", preview)}
        productHref={sitePath(base, "/p/{slug}", preview)}
        pageHref={sitePath(base, "/{page}", preview)}
        products={{ result, query, homeHref: home }}
      />
    </>
  );
}
