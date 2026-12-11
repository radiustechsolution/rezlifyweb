import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { BuyBox } from "./Basket";
import { chatHref, money, perUnit, safeUrl, slugHref } from "./helpers";

/** Where "All products" goes: the page that shows the products, else the home page. */
function shopHref(site: PublishedSite): string {
  const page = site.pages.find((p) => p.sections.some((s) => s.type === "products"));
  return `${slugHref(site, page?.slug ?? "")}#shop`;
}

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** What a visitor sees for the starting price: "From ₦x" when choices cost different amounts. */
export function priceOf(product: PublishedProduct): { text: string; from: boolean; kobo: number } {
  const prices = product.variants.map((v) => v.price).filter((n) => Number.isFinite(n));
  let low = prices.length ? Math.min(...prices) : product.price;
  let from = prices.length > 0 && Math.max(...prices) !== low;

  // What must be picked decides the lowest price: the cheapest protein, the smallest size…
  for (const group of product.choiceGroups ?? []) {
    if (group.min < 1) continue;
    const deltas = group.choices.filter((c) => c.available).map((c) => c.priceDelta).sort((a, b) => a - b);
    if (deltas.length === 0) continue;
    low += deltas.slice(0, group.min).reduce((s, d) => s + d, 0);
    if (deltas[0] !== deltas[deltas.length - 1]) from = true;
  }
  low = Math.max(0, low);
  return { text: money(low), from, kobo: low };
}

export function ProductImage({ product, className }: { product: PublishedProduct; className?: string }) {
  const url = safeUrl(product.photos[0]?.url);
  return (
    <div className={cn("an-ph", className)} role={url ? undefined : "img"} aria-label={url ? undefined : `Photo placeholder: ${product.name}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={product.name} loading="lazy" /> : <span>Photo</span>}
    </div>
  );
}

/** One product in the grid on a page. */
export function ProductCard({ site, product }: { site: PublishedSite; product: PublishedProduct }) {
  const price = priceOf(product);
  return (
    <a href={`${site.basePath ?? ""}/shop/${product.slug}`} className="an-rv an-lift block overflow-hidden rounded-[20px] border no-underline md:rounded-[28px]" style={{ background: "var(--an-card)", ...lineBorder }}>
      <ProductImage product={product} className="aspect-square w-full" />
      <div className="p-4 md:p-5">
        <h3 className="an-big m-0 text-[26px] leading-none md:text-[34px]">{product.name}</h3>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[15px]">
          <strong>{price.from ? "From " : ""}{price.text}{perUnit(product.unit)}</strong>
          {product.compareAtPrice ? <s style={muted}>{money(product.compareAtPrice)}</s> : null}
          {!product.inStock && <span className="text-[13px] font-bold" style={{ color: "var(--an-act)" }}>Sold out</span>}
        </div>
      </div>
    </a>
  );
}

/** The page for one product, with the basket. */
export function ProductPage({ site, product }: { site: PublishedSite; product: PublishedProduct }) {
  const price = priceOf(product);
  const { whatsapp, phone } = site.contact;
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}?text=${encodeURIComponent(`Hello, I'd like to order: ${product.name}`)}` : null;
  const rest = product.photos.slice(1).map((p) => safeUrl(p.url)).filter(Boolean) as string[];

  return (
    <section className="pt-4 md:pt-10">
      <a href={shopHref(site)} className="text-sm font-semibold no-underline" style={muted}>← All products</a>
      <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-12">
        <div className="flex flex-col gap-2.5 md:gap-4">
          <ProductImage product={product} className="aspect-square w-full rounded-[20px] md:rounded-[32px]" />
          {rest.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5 md:gap-4">
              {rest.map((url) => (
                <div key={url} className="an-ph aspect-square rounded-[14px] md:rounded-[20px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" loading="lazy" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 md:gap-5">
          <h1 className="an-big m-0 text-[clamp(44px,8vw,96px)] leading-[.92]">{product.name}</h1>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="an-big text-[34px] md:text-[48px]" style={{ color: "var(--an-act)" }}>{price.from ? "From " : ""}{price.text}{perUnit(product.unit)}</span>
            {product.compareAtPrice ? <s className="text-lg" style={muted}>{money(product.compareAtPrice)}</s> : null}
          </div>
          <div className="text-sm font-semibold">{product.inStock ? "In stock" : "Sold out for now"}</div>
          {product.description && <p className="m-0 whitespace-pre-line text-base leading-[1.7]" style={muted}>{product.description}</p>}

          <BuyBox product={product} askHref={wa} chatHref={chatHref(site)} />
        </div>
      </div>
    </section>
  );
}
