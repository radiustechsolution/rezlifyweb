"use client";

/* eslint-disable @next/next/no-img-element -- product photos come from several hosts */

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import { clearCart, writeCart } from "@/lib/cart";
import { formatNaira } from "@/lib/format";
import { OrderError, decodeCart, deliveryLabels, encodeCart, placeCartOrder, quoteCart, type CartLine, type CartQuote, type DeliveryMethod } from "@/lib/orders";
import { cn } from "@/lib/utils";

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN ?? "rezlify.com";

const deliveryHints: Record<DeliveryMethod, string> = {
  meetup: "Check everything, then give the seller your release code.",
  seller_delivery: "The seller sends it all. Confirm in the app when it arrives.",
};

const steps = [
  { title: "You pay Rezlify once", body: "One transfer for the whole cart. The seller doesn't get it yet." },
  { title: "You get your order", body: "Meet up or receive delivery, and check every item." },
  { title: "Seller gets paid", body: "Only when you confirm. Report a problem and we hold the money." },
];

/** Paying for a store's cart: several products, one payment held safely, one delivery. */
export function CartCheckout({ items, store, single = false }: { items: string; store: string | null; single?: boolean }) {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>(() => decodeCart(items));
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [delivery, setDelivery] = useState<DeliveryMethod | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const storeUrl = store ? `https://${store}.${SITES_DOMAIN}` : null;
  const key = encodeCart(lines);

  useEffect(() => {
    if (!lines.length) {
      setQuote(null);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    quoteCart(lines)
      .then((q) => {
        if (!live) return;
        setQuote(q);
        setDelivery((d) => (d && q.deliveryOptions.includes(d) ? d : (q.deliveryOptions[0] ?? null)));
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't check your cart."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the cart's content (key) is what matters
  }, [key]);

  // Keep the store's cart in step with changes made here.
  function update(next: CartLine[]) {
    setLines(next);
    // "Buy it now" on one product leaves the store's bag alone.
    if (store && !single) writeCart(store, next);
  }

  const ready = useMemo(() => (quote?.items ?? []).filter((i) => i.available && i.quantity > 0), [quote]);
  const here = `/checkout/cart?items=${encodeURIComponent(key)}${store ? `&from=${store}` : ""}${single ? "&single=1" : ""}`;

  async function pay() {
    if (!quote?.canCheckout || !delivery) return;
    setBusy(true);
    setError("");
    try {
      const order = await placeCartOrder({ lines: ready.map((i) => ({ id: i.listingId, quantity: i.quantity })), delivery, note });
      if (store && !single) clearCart(store);
      router.push(`/orders/${order.id}`);
    } catch (e) {
      if (e instanceof OrderError && e.status === 401) {
        router.push(`/login?next=${encodeURIComponent(here)}`);
        return;
      }
      if (e instanceof OrderError && e.code === "email_unverified") {
        router.push(`/verify-email?next=${encodeURIComponent(here)}`);
        return;
      }
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const total = quote?.total ?? 0;

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-md rounded-[20px] border border-line bg-card p-6 text-center">
        <h1 className="text-lg font-extrabold">Your cart is empty</h1>
        <p className="mt-1.5 text-sm text-muted">Add products marked Buy now on the store&apos;s page.</p>
        {storeUrl ? (
          <a href={storeUrl} className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3">
            Back to the store
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl pb-24 sm:pb-0">
      {storeUrl ? (
        <a href={storeUrl} className="text-sm font-semibold text-muted hover:text-ink">
          ← Back to {quote?.store?.name ?? "the store"}
        </a>
      ) : null}
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Checkout</h1>
      {quote?.store ? (
        <p className="mt-1 text-sm text-muted">
          From <span className="font-semibold text-ink">{quote.store.name}</span> · one payment, one delivery
        </p>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* Products */}
          <section className="rounded-2xl border border-line bg-card">
            <ul className="divide-y divide-line">
              {lines.map((l) => {
                const item = quote?.items.find((i) => i.listingId === l.id);
                return (
                  <li key={l.id} className="flex gap-3 p-3 sm:p-4">
                    {item?.photoUrl ? <img src={item.photoUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-20 sm:w-20" /> : <span className="h-16 w-16 shrink-0 rounded-xl bg-sand sm:h-20 sm:w-20" />}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{item?.title ?? (loading ? "Checking…" : "Product")}</p>
                      {item?.available ? (
                        <p className="mt-0.5 text-sm text-muted">
                          {formatNaira(item.unitPrice ?? 0)} each{item.trimmed ? ` · only ${item.maxQuantity} left` : ""}
                        </p>
                      ) : item ? (
                        <p className="mt-0.5 text-sm font-semibold text-danger-600">{item.problem}</p>
                      ) : null}
                      <div className="mt-2 flex items-center gap-3">
                        {item?.available ? (
                          <span className="inline-flex items-center rounded-lg border border-line-strong">
                            <button type="button" aria-label="One less" disabled={busy || item.quantity <= 1} onClick={() => update(lines.map((x) => (x.id === l.id ? { ...x, quantity: x.quantity - 1 } : x)))} className="h-8 w-8 disabled:opacity-30">
                              −
                            </button>
                            <span className="w-7 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                            <button type="button" aria-label="One more" disabled={busy || item.quantity >= item.maxQuantity} onClick={() => update(lines.map((x) => (x.id === l.id ? { ...x, quantity: Math.min(item.maxQuantity, x.quantity + 1) } : x)))} className="h-8 w-8 disabled:opacity-30">
                              +
                            </button>
                          </span>
                        ) : null}
                        <button type="button" disabled={busy} onClick={() => update(lines.filter((x) => x.id !== l.id))} className="text-xs font-semibold text-muted hover:text-ink">
                          Remove
                        </button>
                      </div>
                    </div>
                    {item?.available ? <p className="shrink-0 text-[15px] font-extrabold">{formatNaira(item.amount ?? 0)}</p> : null}
                  </li>
                );
              })}
            </ul>
          </section>

          {quote?.problems.length ? (
            <div className="space-y-1 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {quote.problems.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          ) : null}

          {/* Delivery */}
          {quote && quote.deliveryOptions.length ? (
            <section className="rounded-2xl border border-line bg-card p-4">
              <h2 className="text-sm font-bold">How do you want to get your order?</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {quote.deliveryOptions.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDelivery(id)}
                    aria-pressed={delivery === id}
                    className={cn("rounded-xl border p-3 text-left transition-colors", delivery === id ? "border-ink bg-sand ring-1 ring-ink" : "border-line-strong hover:bg-paper")}
                  >
                    <span className="block text-sm font-semibold">{deliveryLabels[id]}</span>
                    <span className="mt-0.5 block text-xs text-muted">{deliveryHints[id]}</span>
                  </button>
                ))}
              </div>
              <label className="mt-4 block">
                <span className="text-xs font-semibold text-ink-3">Note for the seller (optional)</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 500))}
                  rows={2}
                  placeholder={delivery === "meetup" ? "e.g. I can meet at the mall on Saturday" : "e.g. Delivery address and best time"}
                  className="mt-1.5 w-full resize-none rounded-xl border border-line-strong bg-card px-3 py-2.5 text-base outline-none focus:border-ink sm:text-sm"
                />
              </label>
            </section>
          ) : null}

          <section className="rounded-2xl bg-sand p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-bold">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              Your money is protected
            </h2>
            <ol className="mt-3 space-y-3">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">{i + 1}</span>
                  <span className="text-sm leading-snug">
                    <span className="font-semibold">{s.title}</span>
                    <span className="block text-xs text-muted">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="hidden rounded-2xl border border-line bg-card p-4 lg:block">
            <Totals count={quote?.count ?? 0} total={total} loading={loading} />
            {error ? <p className="mt-3 text-sm font-medium text-danger-600">{error}</p> : null}
            <PayButton busy={busy} disabled={!quote?.canCheckout || !delivery || loading} total={total} onClick={pay} className="mt-4" />
            <p className="mt-2 text-center text-xs text-muted">No fee for buyers.</p>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 lg:hidden">
        {error ? <p className="mb-2 text-sm font-medium text-danger-600">{error}</p> : null}
        <PayButton busy={busy} disabled={!quote?.canCheckout || !delivery || loading} total={total} onClick={pay} />
      </div>
    </div>
  );
}

function Totals({ count, total, loading }: { count: number; total: number; loading: boolean }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">
          {count} item{count === 1 ? "" : "s"}
        </dt>
        <dd className="font-semibold">{loading ? "…" : formatNaira(total)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">Buyer fee</dt>
        <dd className="font-semibold">₦0</dd>
      </div>
      <div className="flex justify-between border-t border-line pt-2 text-base">
        <dt className="font-bold">You pay</dt>
        <dd className="font-extrabold">{loading ? "…" : formatNaira(total)}</dd>
      </div>
    </dl>
  );
}

function PayButton({ busy, disabled, total, onClick, className }: { busy: boolean; disabled: boolean; total: number; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || disabled}
      className={cn("inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-ink px-5 text-[15px] font-bold text-white transition-colors hover:bg-ink-3 disabled:opacity-60", className)}
    >
      {busy ? "Getting payment details…" : `Continue to pay ${formatNaira(total)}`}
    </button>
  );
}
