import type { ReactNode } from "react";
import { findCategory } from "./anchor/helpers";
import type { PublishedPage, PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { Feast } from "./feast/Feast";
import { Muse } from "./muse/Muse";
import { Studio } from "./studio/Studio";
import { Salon } from "./salon/Salon";
import { Volt } from "./volt/Volt";
import { Aura } from "./aura/Aura";
import { Lens } from "./lens/Lens";
import { Haven } from "./haven/Haven";
import { Home } from "./home/Home";
import { Tech } from "./tech/Tech";
import { Mall } from "./mall/Mall";
import { Fashion } from "./fashion/Fashion";
import { Hush } from "./hush/Hush";
import { Swift } from "./swift/Swift";
import { Bakery } from "./bakery/Bakery";
import { Market } from "./market/Market";
import { Glow } from "./glow/Glow";
import { Hearth } from "./hearth/Hearth";
import { Orbit } from "./orbit/Orbit";

/**
 * Draws one page of a published website in its design. A design is added here when it is built in code.
 * A website whose design isn't built yet shows a plain page, so a published site never breaks.
 */
export function renderTemplate(site: PublishedSite, page: PublishedPage): ReactNode {
  switch (site.templateKey) {
    case "volt":
      return <Volt site={site} page={page} />;
    case "aura":
      return <Aura site={site} page={page} />;
    case "lens":
      return <Lens site={site} page={page} />;
    case "dwell":
      return <Haven site={site} page={page} />;
    case "orbit":
      return <Orbit site={site} page={page} />;
    case "studio":
      return <Studio site={site} page={page} />;
    case "salon":
      return <Salon site={site} page={page} />;
    case "feast":
      return <Feast site={site} page={page} />;
    case "muse":
      return <Muse site={site} page={page} />;
    case "home":
      return <Home site={site} page={page} />;
    case "tech":
      return <Tech site={site} page={page} />;
    case "mall":
      return <Mall site={site} page={page} />;
    case "fashion":
      return <Fashion site={site} page={page} />;
    case "hush":
      return <Hush site={site} page={page} />;
    case "swift":
      return <Swift site={site} page={page} />;
    case "bakery":
      return <Bakery site={site} page={page} />;
    case "market":
      return <Market site={site} page={page} />;
    case "glow":
      return <Glow site={site} page={page} />;
    case "hearth":
    case "cornerstone":
    case "lumen":
    case "beacon":
    case "shelf":
      return <Hearth site={site} page={page} />;
    default:
      return <Plain site={site} page={page} />;
  }
}

function Plain({ site, page }: { site: PublishedSite; page: PublishedPage }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-extrabold">{site.title}</h1>
      {site.tagline && <p className="mt-2 text-muted">{site.tagline}</p>}
      <h2 className="mt-8 text-xl font-bold">{page.title}</h2>
      {site.contact.phone && <p className="mt-4 text-sm">Call {site.contact.phone}</p>}
    </main>
  );
}

/** One book's own page, inside the Shelf design. */
export function renderBook(site: PublishedSite, slug: string): ReactNode {
  const page: PublishedPage = { key: "book", slug: "book", title: "Book", showInMenu: false, seoTitle: null, seoDescription: null, sections: [] };
  return <Hearth site={site} page={page} bookSlug={slug} />;
}

/** One product's own page, inside the website's design. */
export function renderProduct(site: PublishedSite, product: PublishedProduct): ReactNode {
  const shop: PublishedPage = { key: "shop", slug: "shop", title: product.name ?? "Shop", showInMenu: false, seoTitle: null, seoDescription: null, sections: [] };
  if (site.templateKey === "orbit") return <Orbit site={site} page={shop} product={product} />;
  if (site.templateKey === "salon") return <Salon site={site} page={shop} product={product} />;
  if (site.templateKey === "volt") return <Volt site={site} page={shop} product={product} />;
  if (site.templateKey === "aura") return <Aura site={site} page={shop} product={product} />;
  if (site.templateKey === "lens") return <Lens site={site} page={shop} product={product} />;
  if (site.templateKey === "dwell") return <Haven site={site} page={shop} product={product} />;
  if (site.templateKey === "feast") return <Feast site={site} page={shop} product={product} />;
  if (site.templateKey === "muse") return <Muse site={site} page={shop} product={product} />;
  if (site.templateKey === "home") return <Home site={site} page={shop} product={product} />;
  if (site.templateKey === "tech") return <Tech site={site} page={shop} product={product} />;
  if (site.templateKey === "mall") return <Mall site={site} page={shop} product={product} />;
  if (site.templateKey === "fashion") return <Fashion site={site} page={shop} product={product} />;
  if (site.templateKey === "hush") return <Hush site={site} page={shop} product={product} />;
  if (site.templateKey === "swift") return <Swift site={site} page={shop} product={product} />;
  if (site.templateKey === "bakery") return <Bakery site={site} page={shop} product={product} />;
  if (site.templateKey === "market") return <Market site={site} page={shop} product={product} />;
  if (site.templateKey === "glow") return <Glow site={site} page={shop} product={product} />;
  if (site.templateKey === "hearth" || site.templateKey === "cornerstone" || site.templateKey === "lumen" || site.templateKey === "beacon" || site.templateKey === "shelf") return <Hearth site={site} page={shop} product={product} />;
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-extrabold">{product.name}</h1>
    </main>
  );
}

/**
 * A category's own page (every product in it), inside the website's design. `total` is how many products it has;
 * only the first of them may be loaded, and the page asks for the rest. Null when no product has that category.
 */
export function renderCategory(site: PublishedSite, nameOrSlug: string, total?: number): ReactNode | null {
  const name = findCategory(site, nameOrSlug);
  if (!name) return null;
  const view = { categoryView: name, categoryTotal: total } as unknown as PublishedProduct;
  return renderProduct(site, view);
}

/** Where a customer checks on an order. */
export function renderOrderLookup(site: PublishedSite): ReactNode {
  const shop: PublishedPage = { key: "shop", slug: "shop", title: "Your order", showInMenu: false, seoTitle: null, seoDescription: null, sections: [] };
  if (site.templateKey === "orbit") return <Orbit site={site} page={shop} lookup />;
  if (site.templateKey === "salon") return <Salon site={site} page={shop} lookup />;
  if (site.templateKey === "volt") return <Volt site={site} page={shop} lookup />;
  if (site.templateKey === "aura") return <Aura site={site} page={shop} lookup />;
  if (site.templateKey === "lens") return <Lens site={site} page={shop} lookup />;
  if (site.templateKey === "dwell") return <Haven site={site} page={shop} lookup />;
  if (site.templateKey === "feast") return <Feast site={site} page={shop} lookup />;
  if (site.templateKey === "muse") return <Muse site={site} page={shop} lookup />;
  if (site.templateKey === "home") return <Home site={site} page={shop} lookup />;
  if (site.templateKey === "tech") return <Tech site={site} page={shop} lookup />;
  if (site.templateKey === "mall") return <Mall site={site} page={shop} lookup />;
  if (site.templateKey === "fashion") return <Fashion site={site} page={shop} lookup />;
  if (site.templateKey === "hush") return <Hush site={site} page={shop} lookup />;
  if (site.templateKey === "swift") return <Swift site={site} page={shop} lookup />;
  if (site.templateKey === "bakery") return <Bakery site={site} page={shop} lookup />;
  if (site.templateKey === "market") return <Market site={site} page={shop} lookup />;
  if (site.templateKey === "glow") return <Glow site={site} page={shop} lookup />;
  if (site.templateKey === "hearth" || site.templateKey === "cornerstone" || site.templateKey === "lumen" || site.templateKey === "beacon" || site.templateKey === "shelf") return <Hearth site={site} page={shop} lookup />;
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-extrabold">Your order</h1>
    </main>
  );
}
