import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PreviewBar } from "@/components/sites/PreviewBar";
import { SitePage } from "@/components/sites/SitePage";
import { getShopPage } from "@/lib/server/shops";
import { getSite, getSiteStore, siteBase, siteIcons, sitePath } from "@/lib/server/sites";
import { POLICY_TITLES, type PolicyKey } from "@/lib/sites";
import { site as rezlify } from "@/lib/site";

/** A store's policy page: name.rezlify.com/policies/{shipping|returns|privacy|terms}. */

type Props = { params: Promise<{ name: string; key: string }>; searchParams: Promise<{ preview?: string }> };

const KEYS: PolicyKey[] = ["shipping", "returns", "privacy", "terms"];
const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { name, key } = await params;
  const { preview } = await searchParams;
  const found = await getSite(name, preview ?? null);
  if (found.kind !== "page" || !KEYS.includes(key as PolicyKey)) return { title: { absolute: "Rezlify" }, robots: { index: false } };
  return {
    title: { absolute: `${POLICY_TITLES[key as PolicyKey]} · ${found.site.shop.name}` },
    icons: siteIcons(found.site),
    robots: found.site.mode === "preview" ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default async function StorePolicyPage({ params, searchParams }: Props) {
  const { name, key } = await params;
  const { preview: raw } = await searchParams;
  const preview = raw ?? null;
  if (!KEYS.includes(key as PolicyKey)) notFound();
  const found = await getSite(name, preview);
  if (found.kind === "moved") redirect(`https://${found.to}.${SITES_DOMAIN}/policies/${key}`);
  if (found.kind !== "page") notFound();

  const s = found.site;
  const base = await siteBase(s.name, s.customDomain);
  if (s.content.type !== "store") redirect(sitePath(base, "", preview));
  const [page, store] = await Promise.all([getShopPage(s.shop.slug), getSiteStore(s.name, preview)]);

  return (
    <>
      {s.mode === "preview" ? <PreviewBar who={s.reviewing ? "review" : preview ? "shared" : "owner"} isLive={s.isLive} builderUrl={`${rezlify.url}/account/website`} expiresAt={s.previewExpiresAt ?? null} /> : null}
      <SitePage
        content={s.content}
        site={s}
        page={page && page !== "missing" ? page : null}
        rezlify={rezlify.url}
        store={store}
        homeHref={sitePath(base, "", preview)}
        productsHref={sitePath(base, "/products", preview)}
        productHref={sitePath(base, "/p/{slug}", preview)}
        pageHref={sitePath(base, "/{page}", preview)}
        storeView={{ kind: "policy", policy: key as PolicyKey }}
      />
    </>
  );
}
