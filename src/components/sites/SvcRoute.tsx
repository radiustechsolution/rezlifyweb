import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PreviewBar } from "@/components/sites/PreviewBar";
import { SitePage } from "@/components/sites/SitePage";
import { serviceList, tradesOf, type SvcPage } from "@/components/svc/pages";
import { isTemplate } from "@/components/svc/templates";
import { getShopPage, type ShopPage } from "@/lib/server/shops";
import { getSite, siteBase, siteIcons, sitePath } from "@/lib/server/sites";
import { site as rezlify } from "@/lib/site";
import type { SitePublic } from "@/lib/sites";

/**
 * The inner pages of a Services template website: /services, /services/{slug}, /about, /work and
 * /contact (src/proxy.ts maps name.rezlify.com/… onto /site-render/{name}/…). A website without a
 * template has only its home page, so these send people there.
 */

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";

export type SvcRouteKind = SvcPage | "service";

const PATHS: Record<SvcRouteKind, string> = { services: "/services", service: "/services", about: "/about", work: "/work", contact: "/contact" };

async function load(name: string, preview: string | null) {
  const found = await getSite(name, preview);
  if (found.kind !== "page") return { found, page: null as ShopPage | null };
  const page = await getShopPage(found.site.shop.slug);
  return { found, page: page && page !== "missing" ? page : null };
}

const templated = (s: SitePublic) => s.content.type === "business" && isTemplate(s.content.template);

/** The service a /services/{slug} address is about, if they still offer it. */
function findService(s: SitePublic, page: ShopPage | null, slug: string) {
  return serviceList(s.content, tradesOf(page?.shop.artisan)).find((o) => o.key === slug) ?? null;
}

export async function svcMetadata(name: string, preview: string | null, kind: SvcRouteKind, slug?: string): Promise<Metadata> {
  const { found, page } = await load(name, preview);
  if (found.kind !== "page" || !templated(found.site)) return { title: { absolute: "Rezlify" }, robots: { index: false } };
  const s = found.site;
  const shop = s.shop;
  const c = s.content;
  const texts = c.texts ?? {};
  const place = [page?.shop.city, page?.shop.state].filter(Boolean).join(", ");
  const inPlace = place ? ` in ${place}` : "";

  let title: string;
  let description: string;
  let path = PATHS[kind];
  if (kind === "service") {
    const o = slug ? findService(s, page, slug) : null;
    if (!o) return { title: { absolute: shop.name }, icons: siteIcons(s), robots: { index: false } };
    path = `/services/${o.key}`;
    title = `${o.title}${inPlace} · ${shop.name}`;
    description = (texts[`service/${o.key}/body`] || o.text || `${o.title}${inPlace} by ${shop.name}. Send a request and get a reply with a price.`).slice(0, 160);
  } else if (kind === "services") {
    title = `Services · ${shop.name}`;
    description = `What ${shop.name} offers${inPlace}: ${serviceList(c, tradesOf(page?.shop.artisan)).slice(0, 5).map((o) => o.title).join(", ")}.`.slice(0, 160);
  } else if (kind === "about") {
    title = `About · ${shop.name}`;
    description = (c.about?.trim() || `About ${shop.name}${inPlace}.`).slice(0, 160);
  } else if (kind === "work") {
    title = `Our work · ${shop.name}`;
    description = `Jobs and projects by ${shop.name}${inPlace}.`;
  } else {
    title = `Contact · ${shop.name}`;
    description = `Call, chat or send ${shop.name} a request${inPlace}.`;
  }

  const url = `${s.customDomain ? `https://${s.customDomain}` : `https://${s.name}.${SITES_DOMAIN}`}${path}`;
  const image = c.heroPhotoUrl ?? shop.logoUrl ?? undefined;
  return {
    title: { absolute: title },
    description,
    icons: siteIcons(s),
    alternates: { canonical: url },
    robots: s.mode === "preview" ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: "website", url, siteName: shop.name, title, description, images: image ? [{ url: image }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export async function SvcRoute({ name, preview, kind, slug }: { name: string; preview: string | null; kind: SvcRouteKind; slug?: string }) {
  const { found, page } = await load(name, preview);
  const path = kind === "service" ? `/services/${slug ?? ""}` : PATHS[kind];

  if (found.kind === "moved") redirect(`https://${found.to}.${SITES_DOMAIN}${path}`);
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
  // Only template websites have these pages.
  if (!templated(s)) redirect(home);
  // A service that was renamed or removed: their list of services.
  if (kind === "service" && (!slug || !findService(s, page, slug))) redirect(sitePath(base, "/services", preview));

  const view = kind === "service" ? { kind: "service" as const, slug: slug! } : { kind };

  return (
    <>
      {s.mode === "preview" ? <PreviewBar who={s.reviewing ? "review" : preview ? "shared" : "owner"} isLive={s.isLive} builderUrl={`${rezlify.url}/account/website`} expiresAt={s.previewExpiresAt ?? null} /> : null}
      <SitePage
        content={s.content}
        site={s}
        page={page}
        rezlify={rezlify.url}
        homeHref={home}
        workHref={sitePath(base, "/work/{id}", preview)}
        pageHref={sitePath(base, "/{page}", preview)}
        svcView={view}
      />
    </>
  );
}
