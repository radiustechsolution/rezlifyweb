"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSessionStatus } from "@/lib/session";
import { dispatchOrder, fetchOrders, moveOrder, STATUS_LABELS, type OrderPage, type OrderStatus, type SiteOrder } from "@/lib/site-orders";
import { cn } from "@/lib/utils";
import { BuilderLoading } from "./builder/BuilderLoading";
import { CardFeeSettings } from "./CardFeeSettings";
import { DeliverySettings } from "./DeliverySettings";
import { KitchenSettings } from "./KitchenSettings";

const small = "inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
const PAYMENT_LABELS: Record<string, string> = { paid: "Paid online", refund_due: "Refund due", refunded: "Refunded", unpaid: "Not paid yet" };
const PAYOUT_LABELS: Record<string, string> = { not_due: "paid to you once you mark it done", waiting: "on its way to your bank", processing: "being sent", failed: "will retry", successful: "sent to your bank" };
const TABS: (OrderStatus | "all")[] = ["new", "confirmed", "completed", "cancelled", "all"];
const ACTIONS: Record<OrderStatus, string> = { new: "", confirmed: "Confirm order", completed: "Mark as done", cancelled: "Cancel order" };

/** WhatsApp wants the number with the country code and no plus. */
const waNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
};

function when(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** The website's orders: see who ordered what, and move each one along. */
export function OrderManager() {
  const session = useSessionStatus();
  const [tab, setTab] = useState<OrderStatus | "all">("new");
  const [orders, setOrders] = useState<SiteOrder[] | null>(null);
  const [counts, setCounts] = useState<OrderPage["counts"]>({});
  const [meta, setMeta] = useState({ page: 1, lastPage: 1, total: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [riderFor, setRiderFor] = useState<string | null>(null);
  const [rider, setRider] = useState({ name: "", phone: "" });

  const load = useCallback(async (status: OrderStatus | "all", page: number) => {
    try {
      const r = await fetchOrders(status, page);
      setOrders((current) => (page > 1 ? [...(current ?? []), ...r.data] : r.data));
      setCounts(r.counts ?? {});
      setMeta(r.meta);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load your orders.");
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/orders")}`);
    if (session !== "authenticated") return;
    let alive = true;
    fetchOrders(tab)
      .then((r) => {
        if (!alive) return;
        setOrders(r.data);
        setCounts(r.counts ?? {});
        setMeta(r.meta);
        setError("");
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : "We couldn't load your orders."));
    return () => {
      alive = false;
    };
  }, [session, tab]);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  };

  async function move(order: SiteOrder, status: OrderStatus) {
    if (status === "cancelled" && !window.confirm(`Cancel order ${order.code}? The stock goes back on your shelf.`)) return;
    setBusy(order.id);
    try {
      await moveOrder(order.id, status);
      flash(`Order ${order.code}: ${STATUS_LABELS[status].toLowerCase()}.`);
      await load(tab, 1);
    } catch (e) {
      flash(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function sendOut(order: SiteOrder) {
    setBusy(order.id);
    try {
      await dispatchOrder(order.id, rider);
      flash(`Order ${order.code}: out for delivery.`);
      setRiderFor(null);
      await load(tab, 1);
    } catch (e) {
      flash(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">← Your website</Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Orders</h1>
      <p className="mt-1 text-sm text-muted">What customers ordered on your website. Call or message them to confirm, then mark the order as you go.</p>

      <KitchenSettings />
      <DeliverySettings />
      <CardFeeSettings />

      {notice && <p role="status" className="mt-3 rounded-[10px] bg-ink px-4 py-2.5 text-sm font-medium text-white">{notice}</p>}

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Order status">
        {TABS.map((t) => {
          const count = t === "all" ? total : (counts[t] ?? 0);
          return (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setOrders(null); setTab(t); }} className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold", tab === t ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink")}>
              {t === "all" ? "All" : STATUS_LABELS[t]}
              <span className={cn("text-[12px]", tab === t ? "text-white/70" : "text-muted")}>{count}</span>
            </button>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {!error && orders === null && <BuilderLoading label="Loading your orders…" />}
      {orders && orders.length === 0 && <p className="mt-4 rounded-[12px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">No orders here yet.</p>}

      <ul className="mt-4 space-y-3">
        {orders?.map((o) => (
          <li key={o.id} className="rounded-[16px] border border-line bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[17px] font-extrabold tracking-wide">{o.code}</p>
                <p className="text-[13px] text-muted">{when(o.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="text-[17px] font-extrabold">{naira(o.total)}</p>
                <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">{STATUS_LABELS[o.status]} · {PAYMENT_LABELS[o.paymentStatus] ?? "Not paid yet"}</p>
              </div>
            </div>

            <div className="mt-3 rounded-[12px] bg-paper p-3 text-[14px]">
              <p className="font-bold">{o.customerName}</p>
              <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                <a className="font-semibold underline" href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}>{o.phone}</a>
                <a className="font-semibold underline" href={`https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(`Hello ${o.customerName}, about your order ${o.code}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                {o.email && <a className="underline" href={`mailto:${o.email}`}>{o.email}</a>}
              </p>
              {o.neededOn && <p className="mt-1 font-bold">Needed on {new Date(`${o.neededOn}T00:00:00`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>}
              {o.deliverySlotLabel && <p className="mt-1 font-bold">Delivery time: {o.deliverySlotLabel}</p>}
              <p className="mt-1 text-muted">{o.deliveryMethod === "delivery" ? `Deliver to: ${o.address ?? "no address"}${o.deliveryArea ? ` (${o.deliveryArea})` : ""}` : "Will pick up"}</p>
              {o.deliveryMethod === "delivery" && o.deliveryFee > 0 && (
                <p className="mt-1 text-muted">{o.deliveryFeeOnline ? `Delivery fee ${naira(o.deliveryFee)} is in the total.` : `The customer pays the rider ${naira(o.payRider)}.`}</p>
              )}
              {o.dispatchedAt && <p className="mt-1 font-semibold">Out for delivery since {when(o.dispatchedAt)}{o.riderName ? ` · ${o.riderName}` : ""}{o.riderPhone ? ` · ${o.riderPhone}` : ""}</p>}
              {o.note && <p className="mt-1">“{o.note}”</p>}
            </div>

            <ul className="mt-3 space-y-1 text-[14px]">
              {o.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span>{item.name}{item.variant ? ` · ${item.variant}` : ""}{item.choices && item.choices.length > 0 ? ` · ${item.choices.map((c) => c.name).join(", ")}` : ""} × {item.quantityLabel}{item.note ? <em className="block text-[13px] text-muted">“{item.note}”</em> : null}</span>
                  <span className="text-muted">{naira(item.lineTotal)}</span>
                </li>
              ))}
            </ul>

            {o.earnings && (
              <p className="mt-3 rounded-[12px] bg-paper px-3 py-2 text-[13px]">
                <span className="font-bold">You receive {naira(o.earnings.youReceive)}</span>
                <span className="text-muted">
                  {o.earnings.paymentFee > 0 && ` · after ${naira(o.earnings.paymentFee)} payment charge`}
                  {o.earnings.rezlifyFee > 0 && ` · ${naira(o.earnings.rezlifyFee)} Rezlify fee`}
                  {` · ${PAYOUT_LABELS[o.earnings.payoutStatus] ?? ""}`}
                </span>
              </p>
            )}

            {o.status === "confirmed" && o.deliveryMethod === "delivery" && (
              riderFor === o.id ? (
                <div className="mt-3 rounded-[12px] bg-paper p-3">
                  <p className="mb-2 text-[13px] font-semibold">Who is taking it? (optional. The customer sees this.)</p>
                  <div className="flex flex-wrap gap-2">
                    <input className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-[14px]" aria-label="Rider name" placeholder="Rider name" maxLength={80} value={rider.name} onChange={(e) => setRider({ ...rider, name: e.target.value })} />
                    <input className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-[14px]" aria-label="Rider phone" type="tel" inputMode="tel" placeholder="0803 123 4567" maxLength={20} value={rider.phone} onChange={(e) => setRider({ ...rider, phone: e.target.value })} />
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button type="button" disabled={busy !== null} onClick={() => void sendOut(o)} className={cn(small, "border-ink bg-ink text-white hover:bg-ink-3")}>{busy === o.id ? "Saving…" : o.dispatchedAt ? "Update rider" : "Send it out"}</button>
                    <button type="button" className={small} onClick={() => setRiderFor(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <button type="button" disabled={busy !== null} className={small} onClick={() => { setRider({ name: o.riderName ?? "", phone: o.riderPhone ?? "" }); setRiderFor(o.id); }}>
                    {o.dispatchedAt ? "Change rider" : "Out for delivery"}
                  </button>
                </div>
              )
            )}

            {o.next.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {o.next.map((n) => (
                  <button key={n} type="button" disabled={busy !== null} onClick={() => void move(o, n)} className={cn(small, n === "cancelled" ? "text-red-600" : "border-ink bg-ink text-white hover:bg-ink-3")}>
                    {busy === o.id ? "Saving…" : ACTIONS[n]}
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>

      {meta.page < meta.lastPage && (
        <button type="button" className={cn(small, "mt-4")} onClick={() => void load(tab, meta.page + 1)}>Show more</button>
      )}
    </div>
  );
}
