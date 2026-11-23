"use client";

/* eslint-disable @next/next/no-img-element -- photos come from several hosts and must work on any domain */

import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/format";
import { encodeCart, quoteCart, type CartQuote } from "@/lib/orders";
import { cn } from "@/lib/utils";
import type { useCart } from "@/lib/cart";

/**
 * The cart on a store's webpage: a button with a count, and a panel that checks prices and stock
 * with Rezlify, then sends the buyer to Rezlify to pay (one payment, held safely until it arrives).
 * Colours come from the page (--site-accent).
 */

type Cart = ReturnType<typeof useCart>;

const bag = "M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2";

export function CartButton({ count, onClick, dark }: { count: number; onClick: () => void; dark: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
      className={cn("relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 transition-colors", dark ? "ring-white/15 hover:bg-white/10" : "ring-black/10 hover:bg-black/[0.04]")}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={bag} />
      </svg>
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--site-accent)] px-1 text-[11px] font-bold text-[var(--accent-ink)]">{count > 99 ? "99+" : count}</span>
      ) : null}
    </button>
  );
}

/** The small round "add" button on a product photo. */
export function AddToCart({ onAdd, added }: { onAdd: () => void; added: boolean }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={added ? "In your cart: open cart" : "Add to cart"}
      className={cn(
        "absolute bottom-2.5 right-2.5 z-10 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold shadow-lg transition-transform active:scale-95",
        added ? "bg-white text-[var(--accent-text)] ring-1 ring-[var(--site-accent)]" : "bg-[var(--site-accent)] text-[var(--accent-ink)]",
      )}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <path d={added ? "M5 12l5 5 9-10" : "M12 5v14M5 12h14"} />
      </svg>
      {added ? "In cart" : "Add"}
    </button>
  );
}

export function CartDrawer({ open, onClose, cart, store, rezlify, dark }: { open: boolean; onClose: () => void; cart: Cart; store: string; rezlify: string; dark: boolean }) {
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const key = encodeCart(cart.lines);

  // Check prices and stock whenever the cart changes while it's open.
  useEffect(() => {
    if (!open) return;
    if (!cart.lines.length) {
      setQuote(null);
      return;
    }
    let live = true;
    setLoading(true);
    setError("");
    const t = window.setTimeout(() => {
      quoteCart(cart.lines)
        .then((q) => {
          if (!live) return;
          setQuote(q);
          // Quantities trimmed to stock: keep the cart in step.
          const fixed = cart.lines.map((l) => {
            const item = q.items.find((i) => i.listingId === l.id);
            return item && item.available && item.quantity !== l.quantity ? { ...l, quantity: item.quantity } : l;
          });
          if (fixed.some((l, i) => l.quantity !== cart.lines[i].quantity)) cart.set(fixed);
        })
        .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't check your cart."))
        .finally(() => live && setLoading(false));
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the cart's content (key) is what matters
  }, [open, key]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const change = (id: string, quantity: number) => cart.set(quantity <= 0 ? cart.lines.filter((l) => l.id !== id) : cart.lines.map((l) => (l.id === id ? { ...l, quantity } : l)));
  const available = (quote?.items ?? []).filter((i) => i.available);
  const checkoutLines = cart.lines.filter((l) => available.some((i) => i.listingId === l.id));
  const checkoutHref = `${rezlify}/checkout/cart?items=${encodeURIComponent(encodeCart(checkoutLines))}&from=${encodeURIComponent(store)}`;
  const muted = dark ? "text-white/60" : "text-black/55";

  return (
    <div className={cn("fixed inset-0 z-[60]", open ? "" : "pointer-events-none")} aria-hidden={!open}>
      <div onClick={onClose} className={cn("absolute inset-0 bg-black/40 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col shadow-2xl outline-none transition-transform duration-300",
          dark ? "bg-[#0F1514] text-white" : "bg-white text-[#141917]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className={cn("flex items-center justify-between border-b px-5 py-4", dark ? "border-white/10" : "border-black/[0.07]")}>
          <p className="text-lg font-extrabold">Your cart{cart.count ? ` (${cart.count})` : ""}</p>
          <button type="button" onClick={onClose} aria-label="Close" className={cn("flex h-9 w-9 items-center justify-center rounded-full", dark ? "hover:bg-white/10" : "hover:bg-black/[0.05]")}>
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!cart.lines.length ? (
            <div className="py-16 text-center">
              <p className="font-bold">Your cart is empty</p>
              <p className={cn("mt-1 text-sm", muted)}>Tap Add on products marked Buy now.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.lines.map((l) => {
                const item = quote?.items.find((i) => i.listingId === l.id);
                return (
                  <li key={l.id} className="flex gap-3">
                    {item?.photoUrl ? <img src={item.photoUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" referrerPolicy="no-referrer" /> : <span className={cn("h-16 w-16 shrink-0 rounded-xl", dark ? "bg-white/10" : "bg-black/[0.05]")} />}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold">{item?.title ?? (loading ? "Checking…" : "Product")}</p>
                      {item?.available ? (
                        <p className="mt-0.5 text-sm font-bold text-[var(--accent-text)]">{formatNaira((item.unitPrice ?? 0) * l.quantity)}</p>
                      ) : item ? (
                        <p className="mt-0.5 text-xs font-semibold text-red-500">{item.problem}</p>
                      ) : null}
                      {item?.trimmed ? <p className={cn("text-xs", muted)}>Only {item.maxQuantity} left</p> : null}
                      <div className="mt-2 flex items-center gap-2">
                        {item?.available ? (
                          <span className={cn("inline-flex items-center rounded-full ring-1", dark ? "ring-white/15" : "ring-black/10")}>
                            <button type="button" aria-label="One less" onClick={() => change(l.id, l.quantity - 1)} className="h-8 w-8 text-lg leading-none">
                              −
                            </button>
                            <span className="w-6 text-center text-sm font-semibold tabular-nums">{l.quantity}</span>
                            <button type="button" aria-label="One more" disabled={l.quantity >= item.maxQuantity} onClick={() => change(l.id, l.quantity + 1)} className="h-8 w-8 text-lg leading-none disabled:opacity-30">
                              +
                            </button>
                          </span>
                        ) : null}
                        <button type="button" onClick={() => change(l.id, 0)} className={cn("text-xs font-semibold underline-offset-2 hover:underline", muted)}>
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
            <div className="mt-5 space-y-1 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
              {quote.problems.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          ) : null}
          {error ? <p className="mt-4 text-sm font-medium text-red-500">{error}</p> : null}
        </div>

        {cart.lines.length ? (
          <div className={cn("border-t px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-4", dark ? "border-white/10" : "border-black/[0.07]")}>
            <div className="flex items-baseline justify-between">
              <span className={cn("text-sm", muted)}>Total</span>
              <span className="text-xl font-extrabold">{quote ? formatNaira(quote.total) : "…"}</span>
            </div>
            <a
              href={quote?.canCheckout ? checkoutHref : undefined}
              aria-disabled={!quote?.canCheckout}
              className={cn("mt-4 flex h-12 w-full items-center justify-center rounded-full bg-[var(--site-accent)] text-[15px] font-bold text-[var(--accent-ink)]", !quote?.canCheckout && "pointer-events-none opacity-50")}
            >
              {loading && !quote ? "Checking prices…" : "Check out on Rezlify"}
            </a>
            <p className={cn("mt-2 text-center text-xs", muted)}>One payment, held safely by Rezlify until your order arrives.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
