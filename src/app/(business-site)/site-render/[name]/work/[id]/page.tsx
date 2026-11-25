import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PreviewBar } from "@/components/sites/PreviewBar";
import { SitePage } from "@/components/sites/SitePage";
import { getShopPage } from "@/lib/server/shops";
import { getSite, siteBase, siteIcons, sitePath } from "@/lib/server/sites";
import { site as rezlify } from "@/lib/site";

/**
 * One portfolio project on a business webpage: name.rezlify.com/work/{id} (src/proxy.ts maps it here).
 * Every photo, the story, a way to get in touch, and more of their work.
 */

type Props = { params: Promise<{ name: string; id: string }>; searchParams: Promise<{ preview?: string }> };

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";

async function load(name: string, id: string, preview: string | null) {
  const found = await getSite(name, preview);
  if (found.kind !== "page" || !/^\d{1,10}$/.test(id)) return { found, page: null, project: null };
  const page = await getShopPage(found.site.shop.slug);
  const shopPage = page && page !== "missing" ? page : null;
  const project = shopPage?.shop.portfolio?.find((p) => p.id === Number(id)) ?? null;
  return { found, page: shopPage, project };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { name, id } = await params;
  const { preview } = await searchParams;
  const { found, project } = await load(name, id, preview ?? null);
  if (found.kind !== "page" || !project) return { title: { absolute: "Rezlify" }, robots: { index: false } };

  const shop = found.site.shop;
  const title = `${project.title} · ${shop.name}`;
  const description = project.description?.trim().slice(0, 160) || `${project.title}, by ${shop.name}.`;
  const url = `${found.site.customDomain ? `https://${found.site.customDomain}` : `https://${found.site.name}.${SITES_DOMAIN}`}/work/${project.id}`;
  const image = project.photos[0]?.url ?? undefined;

  return {
    title: { absolute: title },
    description,
    icons: siteIcons(found.site),
    alternates: { canonical: url },
    robots: found.site.mode === "preview" ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: "article", url, siteName: shop.name, title, description, images: image ? [{ url: image }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default async function SiteWork({ params, searchParams }: Props) {
  const { name, id } = await params;
  const { preview: rawPreview } = await searchParams;
  const preview = rawPreview ?? null;
  const { found, page, project } = await load(name, id, preview);

  if (found.kind === "moved") redirect(`https://${found.to}.${SITES_DOMAIN}/work/${id}`);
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
  // A project that was removed, or a page without its portfolio switched on: back home.
  const showsWork = s.content.sections.some((x) => x.key === "portfolio" && x.on);
  if (!project || !showsWork) redirect(home);

  return (
    <>
      {s.mode === "preview" ? <PreviewBar who={s.reviewing ? "review" : preview ? "shared" : "owner"} isLive={s.isLive} builderUrl={`${rezlify.url}/account/website`} expiresAt={s.previewExpiresAt ?? null} /> : null}
      <SitePage
        content={s.content}
        site={s}
        page={page}
        rezlify={rezlify.url}
        productsHref={s.content.type === "store" ? sitePath(base, "/products", preview) : null}
        workHref={sitePath(base, "/work/{id}", preview)}
        pageHref={sitePath(base, "/{page}", preview)}
        work={{ project, homeHref: home }}
      />
    </>
  );
}
