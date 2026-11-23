"use client";

import { useRef, useState } from "react";
import { encodeCart } from "@/lib/orders";
import type { StoreProductPage } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { Icon, Img, ProductGrid, SectionTitle, btnClass, naira, serif, useStore, wishItem } from "./kit";

/**
 * One product on a store: a photo gallery, price, quantity, Add to bag and Buy now, how delivery
 * and payment protection work, the description and details, and more from the store.
 */

const deliveryText: Record<string, { title: string; text: string }> = {
  meetup: { title: "Meet in person", text: "Check it, then hand over your release code." },
  seller_delivery: { title: "Seller delivers", text: "Delivered to you. Confirm when it arrives." },
};

export function StoreProduct({ product }: { product: StoreProductPage }) {
  const { look, links, cart, wish, openBag, site, rezlify, content: c, framed } = useStore();
  const l = product.data;
  const photos = l.photos.length ? l.photos : l.photo ? [l.photo] : [];
  const [at, setAt] = useState(0);
  const [qty, setQty] = useState(1);
  const [shared, setShared] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const max = Math.max(1, Math.min(20, product.stock));
  const canBuy = l.canBuyNow && !product.soldOut;
  const saved = wish?.has(l.id) ?? false;
  const inBag = cart?.lines.find((x) => x.id === l.id);

  function show(i: number) {
    setAt(i);
    const el = strip.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" });
  }

  function addToBag() {
    if (!cart) return;
    cart.add(l.id, qty);
    openBag();
  }

  /** Straight to checkout with just this product (the bag is left as it is). */
  const buyNowHref = site.name ? `${rezlify}/checkout/cart?items=${encodeURIComponent(encodeCart([{ id: l.id, quantity: qty }]))}` : null;

  async function share() {
    const url = typeof window !== "undefined" ? window.location.href.split("?")[0] : "";
    try {
      if (navigator.share) await navigator.share({ title: l.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        window.setTimeout(() => setShared(false), 2000);
      }
    } catch {
      /* closed the share sheet */
    }
  }

  const wrap = "mx-auto w-full max-w-[1400px] px-4 @3xl:px-10";
  const crumbs = (
    <p className="text-[12px] text-[var(--st-muted)]">
      <a href={links.home} className="hover:text-[var(--st-ink)]">
        Home
      </a>
      <span className="mx-2">/</span>
      <a href={links.products({ category: l.category.slug })} className="hover:text-[var(--st-ink)]">
        {l.category.name}
      </a>
      <span className="mx-2">/</span>
      <span className="text-[var(--st-ink)]">{l.title}</span>
    </p>
  );

  return (
    <main className={cn("pb-28 @5xl:pb-24", look === "mega" ? "pt-4" : "pt-6 @3xl:pt-10")}>
      <div className={wrap}>
        {crumbs}
        <div className={cn("mt-5 grid gap-8 @5xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @5xl:gap-14", look === "mega" && "rounded-xl bg-[var(--st-surface)] p-3 @3xl:p-6")}>
          {/* Gallery */}
          <div className="min-w-0 @5xl:sticky @5xl:top-28 @5xl:self-start">
            <div className="relative overflow-hidden bg-[var(--st-soft)]">
              <div
                ref={strip}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const i = Math.round(el.scrollLeft / el.clientWidth);
                  if (i !== at) setAt(i);
                }}
                className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
              >
                {photos.map((p, i) => (
                  <Img key={`${p.url}${i}`} src={p.url} alt={i === 0 ? l.title : ""} className={cn("w-full shrink-0 snap-center object-cover", look === "boutique" ? "aspect-[4/5]" : "aspect-square @5xl:aspect-[4/5]", product.soldOut && "opacity-60")} />
                ))}
                {!photos.length ? <span className="block aspect-square w-full" /> : null}
              </div>
              {product.soldOut ? (
                <span className="pointer-events-none absolute left-4 top-4 bg-[var(--st-ink)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--st-bg)]">Sold out</span>
              ) : null}
              {photos.length > 1 ? (
                <>
                  <button type="button" aria-label="Previous photo" onClick={() => show((at - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow @3xl:flex">
                    <Icon name="left" className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label="Next photo" onClick={() => show((at + 1) % photos.length)} className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow @3xl:flex">
                    <Icon name="right" className="h-4 w-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {at + 1} / {photos.length}
                  </span>
                </>
              ) : null}
            </div>
            {photos.length > 1 ? (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {photos.map((p, i) => (
                  <button key={`t${p.url}${i}`} type="button" onClick={() => show(i)} aria-label={`Photo ${i + 1}`} className={cn("shrink-0 overflow-hidden ring-offset-2 ring-offset-[var(--st-bg)]", look === "mega" && "rounded-md", i === at ? "ring-2 ring-[var(--st-ink)]" : "opacity-70 hover:opacity-100")}>
                    <Img src={p.url} className="h-20 w-16 object-cover @3xl:h-24 @3xl:w-20" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Details */}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-muted)]">{[l.brand, l.conditionLabel ?? l.condition].filter(Boolean).join(" · ")}</p>
            <h1 className={cn("mt-3 text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-[36px] leading-[1.05] @3xl:text-[52px]") : look === "mega" ? "text-xl font-semibold leading-snug @3xl:text-2xl" : "text-[28px] font-semibold leading-tight tracking-[-0.02em] @3xl:text-[36px]")}>{l.title}</h1>
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <p className={cn("text-[var(--st-ink)]", look === "mega" ? "text-3xl font-bold" : "text-2xl font-semibold")}>{naira(l.price)}</p>
              {l.isNegotiable ? <span className="text-[13px] text-[var(--st-muted)]">Price can be discussed</span> : null}
            </div>
            {canBuy ? (
              <p className="mt-2 text-[13px] text-[var(--st-muted)]">{product.stock <= 5 ? <span className="font-semibold text-[#B45309]">Only {product.stock} left</span> : "In stock"} · No buyer fee</p>
            ) : null}

            {l.highlights.length ? (
              <ul className="mt-5 flex flex-wrap gap-2">
                {l.highlights.map((h) => (
                  <li key={h} className={cn("px-3 py-1.5 text-[13px] text-[var(--st-ink)]", look === "mega" ? "rounded-full bg-[var(--st-soft)]" : "border border-[var(--st-line)]")}>
                    {h}
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Buy */}
            <div className="mt-7 border-t border-[var(--st-line)] pt-7">
              {canBuy ? (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-muted)]">Quantity</p>
                  <div className="mt-2.5 flex flex-wrap items-stretch gap-3">
                    <div className={cn("inline-flex h-14 items-stretch border border-[var(--st-line)]", look === "mega" && "rounded-lg")}>
                      <button type="button" aria-label="One less" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="w-12 disabled:opacity-30">
                        <Icon name="minus" className="mx-auto h-4 w-4" />
                      </button>
                      <span className="flex w-12 items-center justify-center border-x border-[var(--st-line)] text-base font-semibold tabular-nums">{qty}</span>
                      <button type="button" aria-label="One more" disabled={qty >= max} onClick={() => setQty((q) => q + 1)} className="w-12 disabled:opacity-30">
                        <Icon name="plus" className="mx-auto h-4 w-4" />
                      </button>
                    </div>
                    {wish ? (
                      <button type="button" onClick={() => wish.toggle(wishItem(l))} aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} className={cn("flex h-14 w-14 items-center justify-center border border-[var(--st-line)] text-[var(--st-ink)]", look === "mega" && "rounded-lg")}>
                        <Icon name="heart" className={cn("h-5 w-5", saved && "text-[#E0465E]")} fill={saved} />
                      </button>
                    ) : null}
                    <button type="button" onClick={() => void share()} aria-label="Share" className={cn("flex h-14 w-14 items-center justify-center border border-[var(--st-line)] text-[var(--st-ink)]", look === "mega" && "rounded-lg")}>
                      <Icon name={shared ? "check" : "arrow"} className="h-5 w-5 -rotate-45" />
                    </button>
                  </div>
                  <div className="mt-4 grid gap-3">
                    {cart ? (
                      <button type="button" onClick={addToBag} className={cn(btnClass(look, inBag ? "ghost" : "solid", "lg"), look === "mega" && "h-14 rounded-lg text-[15px]")}>
                        <Icon name="bag" className="h-5 w-5" />
                        {inBag ? `Add ${qty} more · ${inBag.quantity} in bag` : "Add to bag"}
                      </button>
                    ) : (
                      <span className={cn(btnClass(look, "solid", "lg"), "cursor-default")} title="Works on your live page">
                        <Icon name="bag" className="h-5 w-5" />
                        Add to bag
                      </span>
                    )}
                    {buyNowHref && !framed ? (
                      <a href={`${buyNowHref}&from=${encodeURIComponent(site.name ?? "")}&single=1`} className={cn(
                          "inline-flex h-14 w-full items-center justify-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] transition-opacity hover:opacity-90",
                          // Mega store's Add to bag is already in the store colour, so Buy it now is dark there.
                          look === "mega" ? "rounded-lg bg-[var(--st-ink)] text-[15px] normal-case tracking-normal text-white" : "bg-[var(--st-accent)] text-[var(--accent-ink)]",
                        )}>
                        <Icon name="bolt" className="h-4 w-4" fill />
                        Buy it now
                      </a>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className={cn("p-5", look === "mega" ? "rounded-lg bg-[var(--st-soft)]" : "bg-[var(--st-soft)]")}>
                  <p className="font-semibold text-[var(--st-ink)]">{product.soldOut ? "Sold out" : "Ask the seller about this one"}</p>
                  <p className="mt-1 text-sm text-[var(--st-muted)]">{product.soldOut ? "Message us and we'll tell you when it's back." : "This product can't be paid for online yet. Message us to arrange it."}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {c.contact.whatsapp ? (
                      <a href={`https://wa.me/234${c.contact.whatsapp.replace(/^0/, "")}?text=${encodeURIComponent(`Hi, I'm interested in "${l.title}"`)}`} target="_blank" rel="noopener noreferrer" className={cn(btnClass(look, "solid"), "w-auto px-6")}>
                        <Icon name="whatsapp" className="h-4 w-4" />
                        WhatsApp us
                      </a>
                    ) : null}
                    <a href={`${rezlify}/item/${l.slug}-${l.id}`} target="_blank" rel="noopener noreferrer" className={cn(btnClass(look, "ghost"), "w-auto px-6")}>
                      Chat on Rezlify
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Promise */}
            <ul className="mt-7 space-y-4 border-y border-[var(--st-line)] py-6">
              <li className="flex gap-3.5">
                <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--st-ink)]" stroke={1.4} />
                <span className="text-[14px]">
                  <span className="font-semibold text-[var(--st-ink)]">Payment held by Rezlify</span>
                  <span className="block text-[var(--st-muted)]">We&apos;re paid only after you confirm your order arrived. Something wrong? Report it and the money stays safe.</span>
                </span>
              </li>
              {(l.deliveryOptions ?? []).map((d) =>
                deliveryText[d] ? (
                  <li key={d} className="flex gap-3.5">
                    <Icon name={d === "meetup" ? "pin" : "truck"} className="mt-0.5 h-5 w-5 shrink-0 text-[var(--st-ink)]" stroke={1.4} />
                    <span className="text-[14px]">
                      <span className="font-semibold text-[var(--st-ink)]">{deliveryText[d].title}</span>
                      <span className="block text-[var(--st-muted)]">
                        {deliveryText[d].text}
                        {d === "meetup" ? ` ${l.location.city}, ${l.location.state}.` : ""}
                      </span>
                    </span>
                  </li>
                ) : null,
              )}
            </ul>

            {/* Description and details */}
            <div className="divide-y divide-[var(--st-line)] border-b border-[var(--st-line)]">
              <details className="group py-5" open>
                <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--st-ink)] [&::-webkit-details-marker]:hidden">
                  Description
                  <Icon name="plus" className="h-4 w-4 transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-4 whitespace-pre-line break-words text-[15px] leading-relaxed text-[var(--st-muted)]">{l.description}</p>
              </details>
              {l.specs.length ? (
                <details className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--st-ink)] [&::-webkit-details-marker]:hidden">
                    Details
                    <Icon name="plus" className="h-4 w-4 transition-transform group-open:rotate-45" />
                  </summary>
                  <dl className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-x-4 gap-y-2.5 text-[14px]">
                    {l.specs.map((s) => (
                      <div key={s.label} className="contents">
                        <dt className="text-[var(--st-muted)]">{s.label}</dt>
                        <dd className="text-[var(--st-ink)]">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              ) : null}
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--st-ink)] [&::-webkit-details-marker]:hidden">
                  Sold by
                  <Icon name="plus" className="h-4 w-4 transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-4 text-[14px] text-[var(--st-muted)]">
                  <span className="font-semibold text-[var(--st-ink)]">{site.shop.name}</span>
                  {site.shop.isVerified ? " · ID verified by Rezlify" : ""}
                  {l.seller.ratingCount ? ` · ${l.seller.ratingAvg.toFixed(1)} stars from ${l.seller.ratingCount} reviews` : ""}
                </p>
              </details>
            </div>
          </div>
        </div>

        {product.related.length ? (
          <section className={cn(look === "mega" ? "mt-4 overflow-hidden rounded-xl bg-[var(--st-surface)] pb-3" : "mt-20 @3xl:mt-28")}>
            <SectionTitle kicker="From the same shop" title="You May Also Like" action={{ href: links.products(), label: "View all" }} />
            <div className={cn(look === "mega" && "px-3")}>
              <ProductGrid items={product.related.slice(0, 8)} />
            </div>
          </section>
        ) : null}
      </div>

      {/* Phones: Add to bag always in reach */}
      {canBuy && cart ? (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-[var(--st-line)] bg-[var(--st-bg)]/95 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 backdrop-blur @5xl:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-[var(--st-muted)]">{l.title}</p>
            <p className="text-[16px] font-bold text-[var(--st-ink)]">{naira(l.price * qty)}</p>
          </div>
          <button type="button" onClick={addToBag} className={cn(btnClass(look, "solid"), "w-auto px-6", look === "mega" && "h-11")}>
            <Icon name="bag" className="h-4 w-4" />
            Add to bag
          </button>
        </div>
      ) : null}
    </main>
  );
}
