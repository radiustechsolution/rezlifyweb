"use client";

/* eslint-disable @next/next/no-img-element -- photos come from several hosts and must work on any domain */

import { useEffect, useRef, useState } from "react";
import { encodeCart, quoteCart, type CartQuote } from "@/lib/orders";
import type { SocialKey } from "@/lib/sites";
import type { ListingSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Icon, Img, naira, serif, useStore, btnClass, type IconName } from "./kit";

/**
 * The frame around every store page: announcement bar, header (logo, search, categories,
 * wishlist, bag), the bag and wishlist panels, the quick-add window and the footer.
 */

const waLink = (n: string) => `https://wa.me/234${n.replace(/^0/, "")}`;

/* ------------------------------- announcement ------------------------------- */

export function Announcement() {
  const { content, links, look } = useStore();
  const a = content.store?.announcement;
  if (!a?.text) return null;
  const href = links.target(a.link);
  const body = (
    <span className="inline-flex items-center gap-2">
      {a.text}
      {href ? <Icon name="arrow" className="h-3.5 w-3.5" /> : null}
    </span>
  );
  return (
    <div
      className={cn(
        "px-4 py-2.5 text-center text-[12px]",
        look === "boutique" ? "bg-[var(--st-ink)] font-medium uppercase tracking-[0.2em] text-[var(--st-bg)]" : look === "mega" ? "bg-[var(--st-ink)] font-semibold text-white" : "bg-[var(--st-ink)] font-medium tracking-wide text-white",
      )}
    >
      {href ? (
        <a href={href} className="hover:underline">
          {body}
        </a>
      ) : (
        body
      )}
    </div>
  );
}

/* --------------------------------- header --------------------------------- */

function Logo({ big = false }: { big?: boolean }) {
  const { site, page, look, links, content } = useStore();
  const name = page?.shop.name ?? site.shop.name;
  const brand = content.brand;
  // Their own logo (any shape, shown as it is), or the business photo as a small circle.
  if (brand?.logoUrl) {
    return (
      <a href={links.home} aria-label={name} className="flex min-w-0 items-center gap-2.5">
        <Img src={brand.logoUrl} alt={brand.showName ? "" : name} className={cn("w-auto max-w-[150px] shrink-0 object-contain @3xl:max-w-[200px]", big ? "h-11 @3xl:h-12" : "h-9 @3xl:h-10")} />
        {brand.showName ? (
          <span
            className={cn(
              "min-w-0 truncate text-[var(--st-ink)]",
              look === "boutique" ? cn(serif, big ? "text-[26px] @3xl:text-[30px]" : "text-xl") : look === "mega" ? "text-lg font-extrabold tracking-tight" : "text-base font-semibold tracking-[-0.02em]",
            )}
          >
            {name}
          </span>
        ) : null}
      </a>
    );
  }
  const logo = site.shop.logoUrl ?? page?.shop.profilePhotoUrl ?? null;
  return (
    <a href={links.home} className="flex min-w-0 items-center gap-2.5">
      {logo ? <Img src={logo} alt="" className={cn("shrink-0 rounded-full object-cover", big ? "h-11 w-11" : "h-9 w-9")} /> : null}
      <span
        className={cn(
          "min-w-0 truncate text-[var(--st-ink)]",
          look === "boutique" ? cn(serif, big ? "text-[30px] @3xl:text-[34px]" : "text-2xl") : look === "mega" ? "text-xl font-extrabold tracking-tight" : "text-lg font-semibold tracking-[-0.02em]",
        )}
      >
        {name}
      </span>
    </a>
  );
}

function IconButton({ icon, label, count, onClick, showLabel = false }: { icon: IconName; label: string; count?: number; onClick: () => void; showLabel?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={count ? `${label}, ${count}` : label} className="relative inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-1.5 text-[var(--st-ink)] transition-colors hover:bg-[var(--st-soft)]">
      <Icon name={icon} className="h-[22px] w-[22px]" />
      {showLabel ? <span className="hidden text-[13px] font-semibold @5xl:inline">{label}</span> : null}
      {count ? (
        <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--st-accent)] px-1 text-[10px] font-bold text-[var(--accent-ink)]">{count > 99 ? "99+" : count}</span>
      ) : null}
    </button>
  );
}

function SearchBox({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const { links, look } = useStore();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim()) return;
        onDone?.();
        window.location.href = links.products({ q: q.trim() });
      }}
      className={cn(
        "flex h-11 w-full items-center gap-2 px-4",
        look === "mega" ? "rounded-full bg-[var(--st-soft)] ring-1 ring-[var(--st-line)] focus-within:ring-2 focus-within:ring-[var(--st-accent)]" : look === "boutique" ? "border-b border-[var(--st-ink)] px-0" : "border-b border-[var(--st-line)] px-0 focus-within:border-[var(--st-ink)]",
      )}
      role="search"
    >
      <Icon name="search" className="h-[18px] w-[18px] shrink-0 text-[var(--st-muted)]" />
      <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} placeholder="Search products" aria-label="Search products" className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-[var(--st-ink)] outline-none placeholder:text-[var(--st-muted)]" />
      {look === "mega" ? (
        <button type="submit" className="-mr-3 h-9 rounded-full bg-[var(--st-accent)] px-4 text-[13px] font-semibold text-[var(--accent-ink)]">
          Search
        </button>
      ) : null}
    </form>
  );
}

export function Header() {
  const { look, store, links, cart, wish, openBag, openWish, framed } = useStore();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const cats = (store?.menu ?? store?.categories ?? []).slice(0, look === "mega" ? 12 : 5);
  const linkProps = framed ? { target: "_blank", rel: "noopener noreferrer" } : {};

  const icons = (
    <div className="flex shrink-0 items-center gap-0.5">
      {look !== "mega" ? <IconButton icon="search" label="Search" onClick={() => setSearch(true)} /> : null}
      {wish ? <IconButton icon="heart" label="Saved" count={wish.count} onClick={openWish} showLabel={look === "mega"} /> : null}
      {cart ? <IconButton icon="bag" label="Bag" count={cart.count} onClick={openBag} showLabel={look === "mega"} /> : null}
    </div>
  );
  const burger = <IconButton icon="menu" label="Menu" onClick={() => setMenu(true)} />;

  return (
    <>
      <header className={cn("sticky top-0 z-30 border-b border-[var(--st-line)]", look === "mega" ? "bg-[var(--st-surface)]" : "bg-[var(--st-bg)]/95 backdrop-blur")}>
        {look === "boutique" ? (
          <>
            <div className="mx-auto grid h-[72px] max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 @3xl:h-24 @3xl:px-10">
              <div className="flex items-center">
                <span className="@5xl:hidden">{burger}</span>
                <span className="hidden @5xl:inline-flex">
                  <IconButton icon="search" label="Search" onClick={() => setSearch(true)} />
                </span>
              </div>
              <Logo big />
              <div className="flex justify-end">
                <div className="flex items-center gap-0.5">
                  {wish ? <IconButton icon="heart" label="Saved" count={wish.count} onClick={openWish} /> : null}
                  {cart ? <IconButton icon="bag" label="Bag" count={cart.count} onClick={openBag} /> : null}
                </div>
              </div>
            </div>
            <nav className="hidden h-12 items-center justify-center gap-10 border-t border-[var(--st-line)] text-[12px] font-semibold uppercase tracking-[0.22em] text-[var(--st-ink)] @5xl:flex">
              <a href={links.products()} {...linkProps} className="hover:opacity-60">
                Shop all
              </a>
              {cats.map((c) => (
                <a key={c.slug} href={links.products({ category: c.slug })} {...linkProps} className="hover:opacity-60">
                  {c.name}
                </a>
              ))}
            </nav>
          </>
        ) : look === "mega" ? (
          <>
            <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-3 @3xl:h-[72px] @3xl:gap-6 @3xl:px-6">
              <span className="@5xl:hidden">{burger}</span>
              <Logo />
              <div className="ml-auto hidden max-w-2xl flex-1 @3xl:block">
                <SearchBox />
              </div>
              <div className="ml-auto @3xl:ml-0">{icons}</div>
            </div>
            <div className="px-3 pb-3 @3xl:hidden">
              <SearchBox />
            </div>
            <nav className="no-scrollbar hidden gap-1 overflow-x-auto border-t border-[var(--st-line)] px-6 py-2 text-[13px] font-medium @5xl:flex">
              <a href={links.products()} {...linkProps} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--st-accent)] px-3.5 py-1.5 font-semibold text-[var(--accent-ink)]">
                <Icon name="grid" className="h-4 w-4" />
                All categories
              </a>
              <a href={links.products({ buy_now: "1" })} {...linkProps} className="shrink-0 rounded-full px-3.5 py-1.5 text-[var(--st-ink)] hover:bg-[var(--st-soft)]">
                Buy now
              </a>
              {cats.map((c) => (
                <a key={c.slug} href={links.products({ category: c.slug })} {...linkProps} className="shrink-0 rounded-full px-3.5 py-1.5 text-[var(--st-ink)] hover:bg-[var(--st-soft)]">
                  {c.name}
                </a>
              ))}
            </nav>
          </>
        ) : (
          <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 @3xl:h-[72px] @3xl:px-10">
            <span className="@5xl:hidden">{burger}</span>
            <Logo />
            <nav className="ml-10 hidden items-center gap-7 text-[14px] text-[var(--st-ink)] @5xl:flex">
              <a href={links.products()} {...linkProps} className="hover:opacity-60">
                Shop
              </a>
              {cats.slice(0, 4).map((c) => (
                <a key={c.slug} href={links.products({ category: c.slug })} {...linkProps} className="hover:opacity-60">
                  {c.name}
                </a>
              ))}
            </nav>
            <div className="ml-auto">{icons}</div>
          </div>
        )}
      </header>

      {/* Search */}
      <Sheet open={search} onClose={() => setSearch(false)} side="top" label="Search">
        <div className="mx-auto w-full max-w-3xl px-5 pb-8 pt-6">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <SearchBox autoFocus onDone={() => setSearch(false)} />
            </div>
            <IconButton icon="close" label="Close" onClick={() => setSearch(false)} />
          </div>
          {cats.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {cats.map((c) => (
                <a key={c.slug} href={links.products({ category: c.slug })} className="rounded-full border border-[var(--st-line)] px-3.5 py-1.5 text-[13px] text-[var(--st-ink)] hover:border-[var(--st-ink)]">
                  {c.name}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </Sheet>

      {/* Menu (phones) */}
      <Sheet open={menu} onClose={() => setMenu(false)} side="left" label="Menu">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-[var(--st-line)] px-5 py-4">
            <Logo />
            <IconButton icon="close" label="Close" onClick={() => setMenu(false)} />
          </div>
          <div className="px-5 py-4">
            <SearchBox onDone={() => setMenu(false)} />
          </div>
          <nav className="flex-1 overflow-y-auto px-2">
            {[{ slug: "", name: "Shop all", href: links.products() }, { slug: "buynow", name: "Buy now", href: links.products({ buy_now: "1" }) }, ...(store?.menu ?? []).map((c) => ({ ...c, href: links.products({ category: c.slug }) }))].map((c) => (
              <a key={c.slug || "all"} href={c.href} onClick={() => setMenu(false)} className={cn("flex items-center justify-between rounded-lg px-3 py-3.5 text-[15px] text-[var(--st-ink)] hover:bg-[var(--st-soft)]", look === "boutique" && cn(serif, "text-xl"))}>
                {c.name}
                <Icon name="right" className="h-4 w-4 text-[var(--st-muted)]" />
              </a>
            ))}
          </nav>
        </div>
      </Sheet>
    </>
  );
}

/* --------------------------------- sheets --------------------------------- */

/** A panel that slides in (bag, wishlist, menu, search), with a dimmed page behind. */
export function Sheet({ open, onClose, side, label, children }: { open: boolean; onClose: () => void; side: "left" | "right" | "top"; label: string; children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <div className={cn("fixed inset-0 z-[70]", open ? "" : "pointer-events-none")} aria-hidden={!open}>
      <div onClick={onClose} className={cn("absolute inset-0 bg-black/45 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          "absolute bg-[var(--st-bg)] text-[var(--st-ink)] shadow-2xl outline-none transition-transform duration-300 ease-out",
          side === "top" ? "inset-x-0 top-0" : cn("inset-y-0 w-[88%] max-w-[420px]", side === "left" ? "left-0" : "right-0"),
          open ? "translate-x-0 translate-y-0" : side === "top" ? "-translate-y-full" : side === "left" ? "-translate-x-full" : "translate-x-full",
        )}
      >
        {children}
      </div>
    </div>
  );
}

/* ----------------------------------- bag ----------------------------------- */

/** The bag: checks today's prices and stock with Rezlify, then checks out there (one payment, held safely). */
export function Bag({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cart, site, rezlify, look } = useStore();
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lines = cart?.lines ?? [];
  const key = encodeCart(lines);

  useEffect(() => {
    if (!open || !cart) return;
    if (!lines.length) {
      setQuote(null);
      return;
    }
    let live = true;
    setLoading(true);
    setError("");
    const t = window.setTimeout(() => {
      quoteCart(lines)
        .then((q) => {
          if (!live) return;
          setQuote(q);
          const fixed = lines.map((l) => {
            const item = q.items.find((i) => i.listingId === l.id);
            return item && item.available && item.quantity !== l.quantity ? { ...l, quantity: item.quantity } : l;
          });
          if (fixed.some((l, i) => l.quantity !== lines[i].quantity)) cart.set(fixed);
        })
        .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't check your bag."))
        .finally(() => live && setLoading(false));
    }, 200);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the bag's content (key) is what matters
  }, [open, key]);

  if (!cart || !site.name) return null;
  const change = (id: string, quantity: number) => cart.set(quantity <= 0 ? lines.filter((l) => l.id !== id) : lines.map((l) => (l.id === id ? { ...l, quantity } : l)));
  const ok = (quote?.items ?? []).filter((i) => i.available);
  const checkout = `${rezlify}/checkout/cart?items=${encodeURIComponent(encodeCart(lines.filter((l) => ok.some((i) => i.listingId === l.id))))}&from=${encodeURIComponent(site.name)}`;

  return (
    <Sheet open={open} onClose={onClose} side="right" label="Your bag">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[var(--st-line)] px-5 py-4">
          <p className={cn(look === "boutique" ? cn(serif, "text-2xl") : "text-lg font-semibold")}>
            Your bag{cart.count ? ` (${cart.count})` : ""}
          </p>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {!lines.length ? (
            <div className="py-20 text-center">
              <Icon name="bag" className="mx-auto h-10 w-10 text-[var(--st-muted)]" />
              <p className="mt-4 font-semibold">Your bag is empty</p>
              <p className="mt-1 text-sm text-[var(--st-muted)]">Add something you love.</p>
            </div>
          ) : (
            <ul className="space-y-5">
              {lines.map((l) => {
                const item = quote?.items.find((i) => i.listingId === l.id);
                return (
                  <li key={l.id} className="flex gap-4">
                    <Img src={item?.photoUrl} className={cn("h-24 w-20 shrink-0 object-cover", look === "mega" && "rounded-lg")} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[14px] font-medium leading-5">{item?.title ?? (loading ? "Checking…" : "Product")}</p>
                      {item?.available ? <p className="mt-1 text-[14px] font-semibold">{naira((item.unitPrice ?? 0) * l.quantity)}</p> : item ? <p className="mt-1 text-xs font-semibold text-[#C0392B]">{item.problem}</p> : null}
                      {item?.trimmed ? <p className="text-xs text-[var(--st-muted)]">Only {item.maxQuantity} left</p> : null}
                      <div className="mt-2.5 flex items-center gap-3">
                        {item?.available ? <Stepper value={l.quantity} max={item.maxQuantity} onChange={(q) => change(l.id, q)} /> : null}
                        <button type="button" onClick={() => change(l.id, 0)} className="text-xs text-[var(--st-muted)] underline underline-offset-2 hover:text-[var(--st-ink)]">
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {quote?.problems.length ? (
            <div className="mt-5 space-y-1 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
              {quote.problems.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          ) : null}
          {error ? <p className="mt-4 text-sm text-[#C0392B]">{error}</p> : null}
        </div>
        {lines.length ? (
          <div className="border-t border-[var(--st-line)] px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[var(--st-muted)]">Subtotal</span>
              <span className="text-xl font-bold">{quote ? naira(quote.total) : "…"}</span>
            </div>
            <a href={quote?.canCheckout ? checkout : undefined} aria-disabled={!quote?.canCheckout} className={cn(btnClass(look, "solid", "lg"), "mt-4", !quote?.canCheckout && "pointer-events-none opacity-50")}>
              {loading && !quote ? "Checking prices…" : "Check out"}
            </a>
            <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--st-muted)]">
              <Icon name="shield" className="h-3.5 w-3.5" />
              One payment, held safely by Rezlify until your order arrives
            </p>
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}

function Stepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  return (
    <span className="inline-flex h-9 items-center border border-[var(--st-line)]">
      <button type="button" aria-label="One less" onClick={() => onChange(value - 1)} className="flex h-full w-9 items-center justify-center">
        <Icon name="minus" className="h-3.5 w-3.5" />
      </button>
      <span className="w-8 text-center text-sm tabular-nums">{value}</span>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)} className="flex h-full w-9 items-center justify-center disabled:opacity-30">
        <Icon name="plus" className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

/* --------------------------------- wishlist --------------------------------- */

export function Wishlist({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wish, cart, look, links, openBag } = useStore();
  if (!wish) return null;
  return (
    <Sheet open={open} onClose={onClose} side="right" label="Saved">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[var(--st-line)] px-5 py-4">
          <p className={cn(look === "boutique" ? cn(serif, "text-2xl") : "text-lg font-semibold")}>Saved{wish.count ? ` (${wish.count})` : ""}</p>
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {!wish.items.length ? (
            <div className="py-20 text-center">
              <Icon name="heart" className="mx-auto h-10 w-10 text-[var(--st-muted)]" />
              <p className="mt-4 font-semibold">Nothing saved yet</p>
              <p className="mt-1 text-sm text-[var(--st-muted)]">Tap the heart on anything you like.</p>
            </div>
          ) : (
            <ul className="space-y-5">
              {wish.items.map((i) => (
                <li key={i.id} className="flex gap-4">
                  <a href={links.product(i)} {...(links.productOnStore ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
                    <Img src={i.photoUrl} className={cn("h-24 w-20 shrink-0 object-cover", look === "mega" && "rounded-lg")} />
                  </a>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[14px] font-medium leading-5">{i.title}</p>
                    <p className="mt-1 text-[14px] font-semibold">{naira(i.price)}</p>
                    <div className="mt-2.5 flex items-center gap-4">
                      {i.canBuyNow && cart ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!cart.lines.some((l) => l.id === i.id)) cart.add(i.id);
                            onClose();
                            openBag();
                          }}
                          className="text-[13px] font-semibold underline underline-offset-4"
                        >
                          Move to bag
                        </button>
                      ) : null}
                      <button type="button" onClick={() => wish.remove(i.id)} className="text-xs text-[var(--st-muted)] underline underline-offset-2 hover:text-[var(--st-ink)]">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="border-t border-[var(--st-line)] px-5 py-3 text-center text-xs text-[var(--st-muted)]">Saved on this device.</p>
      </div>
    </Sheet>
  );
}

/* --------------------------------- quick add -------------------------------- */

/** "Add to bag" with a quantity, like the store's own little checkout window. */
export function QuickAdd({ item, onClose }: { item: ListingSummary | null; onClose: () => void }) {
  const { cart, look, openBag } = useStore();
  const [qty, setQty] = useState(1);
  useEffect(() => setQty(1), [item?.id]);
  const open = Boolean(item);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!item || !cart) return null;
  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center @2xl:items-center" role="dialog" aria-modal="true" aria-label={`Add ${item.title} to bag`}>
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className={cn("relative w-full max-w-lg bg-[var(--st-surface)] p-6 text-[var(--st-ink)] shadow-2xl @2xl:p-8", look === "mega" ? "rounded-t-2xl @2xl:rounded-2xl" : "")}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--st-soft)]">
          <Icon name="close" className="h-5 w-5" />
        </button>
        <div className="flex gap-4 border-b border-[var(--st-line)] pb-6">
          <Img src={item.photo?.url} className="h-28 w-24 shrink-0 object-cover" />
          <div className="min-w-0 pr-8">
            <p className={cn("line-clamp-2", look === "boutique" ? cn(serif, "text-2xl leading-tight") : "text-lg font-semibold leading-snug")}>{item.title}</p>
            <p className="mt-1.5 text-lg font-bold">{naira(item.price)}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-[var(--st-muted)]">
              <Icon name="shield" className="h-3.5 w-3.5" />
              Payment held by Rezlify until it arrives
            </p>
          </div>
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-muted)]">Quantity</p>
        <div className="mt-2.5 inline-flex h-12 items-stretch border border-[var(--st-line)]">
          <button type="button" aria-label="One less" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="w-12 disabled:opacity-30">
            <Icon name="minus" className="mx-auto h-4 w-4" />
          </button>
          <span className="flex w-14 items-center justify-center border-x border-[var(--st-line)] text-base font-semibold tabular-nums">{qty}</span>
          <button type="button" aria-label="One more" disabled={qty >= 20} onClick={() => setQty((q) => q + 1)} className="w-12 disabled:opacity-30">
            <Icon name="plus" className="mx-auto h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            cart.add(item.id, qty);
            onClose();
            openBag();
          }}
          className={cn(btnClass(look, "solid", "lg"), "mt-6")}
        >
          <Icon name="bag" className="h-5 w-5" />
          Add to bag
        </button>
      </div>
    </div>
  );
}

/* --------------------------------- footer --------------------------------- */

const socialNames: Record<SocialKey, string> = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", x: "X", youtube: "YouTube", linkedin: "LinkedIn" };

export function Footer() {
  const { content: c, site, page, store, links, look, framed, rezlify } = useStore();
  const name = page?.shop.name ?? site.shop.name;
  const place = [page?.shop.city, page?.shop.state].filter(Boolean).join(", ") || site.shop.place;
  const socials = (Object.entries(c.socials) as [SocialKey, string | null][]).filter(([, v]) => v);
  const linkProps = framed ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const head = cn("text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--st-footer-ink)]/60");
  const item = "text-[15px] text-[var(--st-footer-ink)]/90 hover:text-[var(--st-footer-ink)]";

  return (
    <footer className="bg-[var(--st-footer)] text-[var(--st-footer-ink)]">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 @3xl:grid-cols-2 @3xl:px-10 @5xl:grid-cols-[1.4fr_1fr_1fr_1fr] @5xl:py-20">
        <div className="max-w-sm">
          <p className={cn(look === "boutique" ? cn(serif, "text-4xl") : "text-2xl font-bold tracking-tight")}>{name}</p>
          {c.headline && c.headline.trim() !== name ? <p className={cn("mt-3 text-[var(--st-footer-ink)]/80", look === "boutique" && cn(serif, "text-lg italic"))}>— {c.headline}</p> : null}
          {place ? <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--st-footer-ink)]/60">{place}</p> : null}
          <p className="mt-2 text-[11px] uppercase leading-5 tracking-[0.2em] text-[var(--st-footer-ink)]/60">Pay by bank transfer · held safely by Rezlify until your order arrives</p>
        </div>
        <div>
          <p className={head}>Shop</p>
          <ul className="mt-5 space-y-3.5">
            <li>
              <a href={links.products()} {...linkProps} className={item}>
                All products
              </a>
            </li>
            <li>
              <a href={links.products({ buy_now: "1" })} {...linkProps} className={item}>
                Buy now
              </a>
            </li>
            {(store?.menu ?? []).slice(0, 4).map((x) => (
              <li key={x.slug}>
                <a href={links.products({ category: x.slug })} {...linkProps} className={item}>
                  {x.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={head}>Customer care</p>
          <ul className="mt-5 space-y-3.5">
            {c.contact.whatsapp ? (
              <li>
                <a href={waLink(c.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={item}>
                  WhatsApp {c.contact.whatsapp}
                </a>
              </li>
            ) : null}
            {c.contact.phone ? (
              <li>
                <a href={`tel:${c.contact.phone}`} className={item}>
                  Call {c.contact.phone}
                </a>
              </li>
            ) : null}
            {c.contact.email ? (
              <li>
                <a href={`mailto:${c.contact.email}`} className={cn(item, "break-all")}>
                  {c.contact.email}
                </a>
              </li>
            ) : null}
            <li>
              <a href={links.page("track")} {...linkProps} className={item}>
                Track an order
              </a>
            </li>
            <li>
              <a href={links.page("policies/shipping")} {...linkProps} className={item}>
                Shipping
              </a>
            </li>
            <li>
              <a href={links.page("policies/returns")} {...linkProps} className={item}>
                Returns &amp; refunds
              </a>
            </li>
            {c.contact.hours ? <li className="text-[14px] text-[var(--st-footer-ink)]/70">{c.contact.hours}</li> : null}
          </ul>
        </div>
        <div>
          <p className={head}>Follow</p>
          <ul className="mt-5 space-y-3.5">
            {socials.length ? (
              socials.map(([k, url]) => (
                <li key={k}>
                  <a href={url!} target="_blank" rel="noopener noreferrer" className={cn(item, "inline-flex items-center gap-2")}>
                    <Icon name={k} className="h-4 w-4" />
                    {socialNames[k]}
                  </a>
                </li>
              ))
            ) : (
              <li className="text-[14px] text-[var(--st-footer-ink)]/60">Find us on Rezlify</li>
            )}
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 border-t border-[var(--st-footer-ink)]/15 px-5 py-6 text-[11px] uppercase tracking-[0.2em] text-[var(--st-footer-ink)]/60 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:px-10">
        <span>
          © {new Date().getFullYear()} {name}. All rights reserved.
        </span>
        <span className="flex flex-wrap gap-x-5 gap-y-2">
          <a href={links.page("policies/privacy")} {...linkProps} className="hover:text-[var(--st-footer-ink)]">
            Privacy
          </a>
          <a href={links.page("policies/terms")} {...linkProps} className="hover:text-[var(--st-footer-ink)]">
            Terms
          </a>
        </span>
        <a href={`${rezlify}/shops/${site.shop.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-[var(--st-footer-ink)]">
          <Icon name="shield" className="h-3.5 w-3.5" />
          {site.shop.isVerified ? "Verified on Rezlify" : "Powered by Rezlify"}
        </a>
      </div>
    </footer>
  );
}
