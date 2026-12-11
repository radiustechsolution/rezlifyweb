import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { BuyBox } from "./Basket";
import { ProductGallery, ReadMore } from "./ProductBits";
import { categoriesOf, categoryHref, chatHref, money, perUnit, safeUrl, slugHref } from "./helpers";
import { ProductCard, ProductImage, priceOf } from "./ProductCard";
import { MoreProducts } from "../shared/MoreProducts";

export { ProductCard, ProductImage, priceOf };

/** Where "All products" goes: the page that shows the products, else the home page. */
function shopHref(site: PublishedSite): string {
  const page = site.pages.find((p) => p.sections.some((s) => s.type === "products"));
  return `${slugHref(site, page?.slug ?? "")}#shop`;
}

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;

/** Up to four other products: the same category first, then whatever else the shop has. */
function similarTo(site: PublishedSite, product: PublishedProduct): PublishedProduct[] {
  const others = (site.products ?? []).filter((p) => p.id !== product.id);
  const same = others.filter((p) => !!product.category && p.category === product.category);
  const rest = others.filter((p) => !same.includes(p));
  return [...same, ...rest].slice(0, 4);
}

/** The page for one product, with the basket. */
export function ProductPage({ site, product }: { site: PublishedSite; product: PublishedProduct }) {
  const view = product as unknown as { categoryView?: string; categoryTotal?: number };
  if (typeof view.categoryView === "string") return <CategoryPage site={site} name={view.categoryView} total={view.categoryTotal} />;
  const price = priceOf(product);
  const { whatsapp, phone } = site.contact;
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}?text=${encodeURIComponent(`Hello, I'd like to order: ${product.name}`)}` : null;
  const photos = product.photos.map((p) => safeUrl(p.url)).filter(Boolean) as string[];
  const similar = similarTo(site, product);

  return (
    <section className="pt-4 md:pt-8">
      <a href={shopHref(site)} className="text-sm font-semibold no-underline" style={muted}>← All products</a>
      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-12">
        <div className="md:sticky md:top-6 md:self-start">
          <ProductGallery photos={photos} name={product.name} />
        </div>

        <div className="flex flex-col gap-3.5 md:gap-4">
          {product.category && <a href={categoryHref(site, product.category)} className="w-fit text-[11px] font-semibold uppercase tracking-[.14em] no-underline hover:underline" style={muted}>{product.category}</a>}
          <h1 className="an-big m-0 text-[clamp(26px,3.4vw,40px)] leading-[1.08]">{product.name}</h1>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="an-big text-[24px] md:text-[30px]" style={{ color: "var(--an-act)" }}>{price.from ? "From " : ""}{price.text}{perUnit(product.unit)}</span>
            {product.compareAtPrice ? <s className="text-base" style={muted}>{money(product.compareAtPrice)}</s> : null}
          </div>
          <div className="text-[13px] font-semibold">{product.inStock ? "In stock" : "Sold out for now"}</div>
          {product.description && <ReadMore text={product.description} />}

          <BuyBox product={product} askHref={wa} chatHref={chatHref(site)} />
        </div>
      </div>

      {similar.length > 0 && (
        <div className="mt-12 md:mt-20">
          <h2 className="an-big m-0 mb-4 text-[clamp(22px,2.8vw,32px)] leading-[1.1] md:mb-6">You may also like</h2>
          <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-4 md:gap-5">
            {similar.map((p) => <ProductCard key={p.id} site={site} product={p} />)}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * A category's own page: every product in it, four across. It is shown through the same slot as a product page
 * (each design already puts that slot inside its header and footer), marked by `categoryView`. With a lot of
 * products only the first are loaded and "Show more" fetches the rest.
 */
export function CategoryPage({ site, name, total }: { site: PublishedSite; name: string; total?: number }) {
  const products = total === undefined ? (site.products ?? []).filter((p) => p.category === name) : (site.products ?? []);
  const count = total ?? products.length;
  const others = categoriesOf(site).map((c) => c.name).filter((c) => c !== name);

  return (
    <section className="pt-4 md:pt-8">
      <a href={shopHref(site)} className="text-sm font-semibold no-underline" style={muted}>← All products</a>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b pb-4 md:pb-6" style={lineBorder}>
        <h1 className="an-big m-0 text-[clamp(28px,4vw,48px)] leading-[1.05]">{name}</h1>
        <span className="text-sm" style={muted}>{count.toLocaleString("en-NG")} {count === 1 ? "product" : "products"}</span>
      </div>
      {others.length > 0 && (
        <div role="group" aria-label="Other categories" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1" style={{ scrollbarWidth: "none" }}>
          {others.map((c) => (
            <a key={c} href={categoryHref(site, c)} className="flex min-h-10 shrink-0 items-center rounded-full border-[1.5px] px-4 text-sm font-semibold no-underline" style={lineBorder}>{c}</a>
          ))}
        </div>
      )}
      {products.length === 0 ? (
        <p className="m-0 mt-8 text-[15px]" style={muted}>Nothing in this category yet.</p>
      ) : (
        <div className="mt-6 md:mt-8">
          <MoreProducts site={site} initial={products} total={count} params={{ category: name }} />
        </div>
      )}
    </section>
  );
}
