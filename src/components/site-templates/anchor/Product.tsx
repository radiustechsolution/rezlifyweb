import type { PublishedProduct, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { money, perUnit, safeUrl, slugHref } from "./helpers";

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;

/** What a visitor sees for the starting price: "From ₦x" when choices cost different amounts. */
export function priceOf(product: PublishedProduct): { text: string; from: boolean } {
  const prices = product.variants.map((v) => v.price).filter((n) => Number.isFinite(n));
  const low = prices.length ? Math.min(...prices) : product.price;
  return { text: money(low), from: prices.length > 0 && Math.max(...prices) !== low };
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

/** The page for one product. Buying through a basket comes next; until then visitors ask the owner. */
export function ProductPage({ site, product }: { site: PublishedSite; product: PublishedProduct }) {
  const price = priceOf(product);
  const { whatsapp, phone, email } = site.contact;
  const digits = (whatsapp ?? phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}?text=${encodeURIComponent(`Hello, I'd like to order: ${product.name}`)}` : null;
  const reach = wa ?? (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : email ? `mailto:${email}` : null);
  const rest = product.photos.slice(1).map((p) => safeUrl(p.url)).filter(Boolean) as string[];
  const stepNote = product.minQuantity !== 1 || product.quantityStep !== 1 ? `Least you can order: ${product.minQuantity}${perUnit(product.unit).replace(" / ", " ")}.` : "";

  return (
    <section className="pt-4 md:pt-10">
      <a href={`${slugHref(site, "")}#shop`} className="text-sm font-semibold no-underline" style={muted}>← All products</a>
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

          {product.options.map((option) => (
            <div key={option.id}>
              <div className="mb-2 text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{option.name.toUpperCase()}</div>
              <div className="flex flex-wrap gap-2">
                {option.values.map((value) => (
                  <span key={value.id} className="flex min-h-[42px] items-center gap-2 rounded-full border-[1.5px] px-4 text-[15px] font-semibold" style={lineBorder}>
                    {option.kind === "colour" && value.swatch ? <span className="size-4 rounded-full border" style={{ background: value.swatch, ...lineBorder }} /> : null}
                    {value.label}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {stepNote && <p className="m-0 text-[13px]" style={muted}>{stepNote}</p>}

          {reach && product.inStock && (
            <div className="flex flex-col gap-2">
              <a href={reach} target={wa ? "_blank" : undefined} rel={wa ? "noopener noreferrer" : undefined} className="an-btn flex min-h-14 items-center justify-center rounded-full text-base font-bold no-underline" style={accentBg}>
                {wa ? "Order on WhatsApp" : "Contact us to order"} ↗
              </a>
              <span className="text-[13px]" style={muted}>Tell us what you would like and how many.</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
