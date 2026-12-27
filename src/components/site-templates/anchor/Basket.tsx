"use client";

import { PayWaiting } from "@/components/PayWaiting";
import { usePayPopup } from "@/lib/pay-popup";
import { cardFeeOn } from "@/lib/card-fee";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  addToBasket,
  EMPTY_BASKET,
  fetchBasket,
  placeOrder,
  removeLine,
  setLineQuantity,
  type Basket,
  type DeliveryRules,
  type PlacedOrder,
} from "@/lib/site-store";
import type { PublishedProduct } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import { choiceText, dayText, deltaText, money, perUnit } from "./helpers";

type View = "basket" | "checkout" | "pay" | "done";

type Ctx = {
  enabled: boolean;
  basket: Basket;
  add: (productId: number, variantId: number | null, quantity: number, extra?: { choices?: number[]; note?: string }) => Promise<boolean>;
  open: () => void;
};

const BasketContext = createContext<Ctx | null>(null);
export const useBasket = () => useContext(BasketContext);

const muted = { color: "var(--an-mu)" } as const;
const lineBorder = { borderColor: "var(--an-line)" } as const;
const accentBg = { background: "var(--an-btn)", color: "var(--an-btnt)" } as const;
const input = "min-h-12 w-full rounded-[14px] border-[1.5px] bg-transparent px-4 text-base focus:outline-none";
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Holds the visitor's basket for the whole page, and the sliding panel to look at it and check out. */
export function BasketProvider({ site, enabled, slots, children }: { site: string; enabled: boolean; slots?: boolean; children: ReactNode }) {
  const [basket, setBasket] = useState<Basket>(EMPTY_BASKET);
  const [panel, setPanel] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetchBasket(site).then((b) => alive && setBasket(b)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [site, enabled]);

  const add = useCallback(
    async (productId: number, variantId: number | null, quantity: number, extra?: { choices?: number[]; note?: string }) => {
      const next = await addToBasket(site, { product_id: productId, variant_id: variantId, quantity, ...(extra?.choices?.length ? { choices: extra.choices } : {}), ...(extra?.note ? { note: extra.note } : {}) });
      setBasket(next);
      setPanel(true);
      return true;
    },
    [site],
  );

  const value = useMemo<Ctx>(() => ({ enabled, basket, add, open: () => setPanel(true) }), [enabled, basket, add]);

  return (
    <BasketContext.Provider value={value}>
      {enabled && basket.kitchen && !basket.kitchen.open && (
        <div role="status" className="px-4 py-2.5 text-center text-sm font-semibold" style={{ background: "var(--an-tx)", color: "var(--an-bg)" }}>
          {basket.kitchen.message}
        </div>
      )}
      {children}
      {enabled && panel && <Panel site={site} slots={slots} basket={basket} setBasket={setBasket} onClose={() => setPanel(false)} />}
    </BasketContext.Provider>
  );
}

/** The basket button in the header, with how many things are in it. */
export function BasketButton() {
  const ctx = useBasket();
  if (!ctx?.enabled) return null;
  return (
    <button type="button" onClick={ctx.open} aria-label={`Basket, ${ctx.basket.count} ${ctx.basket.count === 1 ? "item" : "items"}`} className="an-btn relative flex min-h-[42px] items-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-bold md:min-h-[46px]" style={lineBorder}>
      Basket
      {ctx.basket.count > 0 && (
        <>
          <span className="flex size-6 items-center justify-center rounded-full text-xs font-extrabold" style={accentBg}>{ctx.basket.count}</span>
          <span className="hidden md:inline">{money(ctx.basket.subtotal)}</span>
        </>
      )}
    </button>
  );
}

/** Choose a size or colour, how much, and add it to the basket. */
export function BuyBox({ product, askHref, chatHref }: { product: PublishedProduct; askHref: string | null; chatHref?: string | null }) {
  const ctx = useBasket();
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const [quantity, setQuantity] = useState(product.minQuantity);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const groups = product.choiceGroups ?? [];
  const [picks, setPicks] = useState<Record<number, number[]>>(() => Object.fromEntries(groups.map((g) => [g.id, g.choices.filter((c) => c.default && c.available).map((c) => c.id)])));
  const [note, setNote] = useState("");

  const picked = product.options.every((o) => chosen[o.id] !== undefined);
  const variant = useMemo(() => {
    if (product.options.length === 0 || !picked) return null;
    const ids = product.options.map((o) => chosen[o.id]);
    return product.variants.find((v) => v.valueIds.length === ids.length && ids.every((id) => v.valueIds.includes(id))) ?? null;
  }, [product, chosen, picked]);

  const extras = groups.reduce((sum, g) => sum + g.choices.filter((c) => (picks[g.id] ?? []).includes(c.id)).reduce((s, c) => s + c.priceDelta, 0), 0);
  const unitPrice = Math.max(0, (variant?.price ?? product.price) + extras);
  const soldOut = !product.inStock || (variant ? variant.inStock === false : false);
  const step = product.quantityStep || 1;

  async function add() {
    if (!ctx) return;
    if (product.options.length > 0 && !variant) return setProblem(picked ? "That choice is not available." : "Choose " + product.options.filter((o) => chosen[o.id] === undefined).map((o) => o.name.toLowerCase()).join(" and ") + " first.");
    for (const g of groups) {
      const n = (picks[g.id] ?? []).length;
      if (n < g.min) return setProblem(g.min > 1 ? `Pick at least ${g.min} for ${g.name.toLowerCase()}.` : `Choose ${g.name.toLowerCase()} first.`);
    }
    setProblem("");
    setBusy(true);
    try {
      await ctx.add(product.id, variant?.id ?? null, quantity, { choices: groups.flatMap((g) => picks[g.id] ?? []), note: note.trim() });
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Could not add it. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      {product.options.map((option) => (
        <div key={option.id}>
          <div className="mb-2 text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{option.name.toUpperCase()}</div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={option.name}>
            {option.values.map((value) => {
              const on = chosen[option.id] === value.id;
              return (
                <button
                  key={value.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setChosen({ ...chosen, [option.id]: value.id })}
                  className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-4 text-[15px] font-semibold"
                  style={on ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : lineBorder}
                >
                  {option.kind === "colour" && value.swatch ? <span className="size-4 rounded-full border" style={{ background: value.swatch, ...lineBorder }} /> : null}
                  {value.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {groups.map((group) => {
        const chosen = picks[group.id] ?? [];
        const full = group.multiple && group.max !== null && chosen.length >= group.max;
        const hint = !group.multiple ? "Pick one" : group.max ? `Pick up to ${group.max}` : "Pick any";
        function toggle(id: number) {
          setProblem("");
          if (!group.multiple) return setPicks({ ...picks, [group.id]: chosen.includes(id) && !group.required ? [] : [id] });
          setPicks({ ...picks, [group.id]: chosen.includes(id) ? chosen.filter((x) => x !== id) : full ? chosen : [...chosen, id] });
        }
        return (
          <div key={group.id}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-xs font-bold tracking-[.1em]">
              <span style={{ color: "var(--an-act)" }}>{group.name.toUpperCase()}</span>
              <span className="font-semibold tracking-normal" style={muted}>{group.required ? "Required" : "Optional"} · {hint}</span>
            </div>
            <div className="flex flex-col gap-2" role={group.multiple ? "group" : "radiogroup"} aria-label={group.name}>
              {group.choices.map((choice) => {
                const on = chosen.includes(choice.id);
                const blocked = !choice.available || (full && !on);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    role={group.multiple ? "checkbox" : "radio"}
                    aria-checked={on}
                    disabled={blocked}
                    onClick={() => toggle(choice.id)}
                    className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-[14px] border-[1.5px] px-3.5 text-left text-[15px] disabled:cursor-not-allowed disabled:opacity-45"
                    style={on ? { borderColor: "var(--an-btn)", background: "color-mix(in srgb, var(--an-btn) 9%, transparent)" } : lineBorder}
                  >
                    <span aria-hidden="true" className={cn("flex size-5 shrink-0 items-center justify-center border-[1.5px] text-[11px] font-extrabold", group.multiple ? "rounded-[6px]" : "rounded-full")} style={on ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : lineBorder}>{on ? "✓" : ""}</span>
                    <span className={cn("min-w-0 flex-1 font-semibold", !choice.available && "line-through")}>{choice.name}</span>
                    {!choice.available ? <span className="text-[13px] font-semibold" style={muted}>Sold out</span> : choice.priceDelta !== 0 ? <span className="text-[14px] font-bold" style={muted}>{deltaText(choice.priceDelta)}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {!soldOut && (
        <div>
          <div className="mb-2 text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>HOW MUCH</div>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Less" disabled={quantity - step < product.minQuantity - 1e-9} onClick={() => setQuantity(round(Math.max(product.minQuantity, quantity - step)))} className="flex size-11 items-center justify-center rounded-full border-[1.5px] text-xl disabled:opacity-40" style={lineBorder}>−</button>
            <span className="min-w-20 text-center text-lg font-bold">{quantity}{perUnit(product.unit).replace(" / ", " ")}</span>
            <button type="button" aria-label="More" onClick={() => setQuantity(round(quantity + step))} className="flex size-11 items-center justify-center rounded-full border-[1.5px] text-xl" style={lineBorder}>+</button>
            <span className="ml-auto text-lg font-extrabold">{money(Math.round(unitPrice * quantity))}</span>
          </div>
        </div>
      )}

      {!soldOut && (groups.length > 0 || !!product.noteLabel) && (
        <label className="block">
          <span className="mb-2 block text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>{(product.noteLabel || "A note").toUpperCase()} <span className="font-semibold tracking-normal" style={muted}>(optional)</span></span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} placeholder="For example: no pepper, less rice" className="w-full rounded-[14px] border-[1.5px] bg-transparent px-4 py-3 text-base focus:outline-none" style={lineBorder} />
        </label>
      )}

      {!soldOut && (product.leadDays ?? 0) > 0 && (
        <p className="m-0 text-[13px] font-semibold" style={muted}>Made to order. It needs {product.leadDays} {product.leadDays === 1 ? "day" : "days"} notice. You choose the date at checkout.</p>
      )}

      {problem && <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--an-act)" }}>{problem}</p>}

      <div className="flex flex-col gap-2">
        {!soldOut && ctx?.enabled && ctx.basket.kitchen && !ctx.basket.kitchen.open && (
          <p role="status" className="m-0 text-center text-[13px] font-semibold" style={muted}>{ctx.basket.kitchen.message}<span className="block font-normal">You can fill your basket now and order when we open.</span></p>
        )}
        {soldOut ? (
          <span className="flex min-h-14 items-center justify-center rounded-full border-[1.5px] text-base font-bold" style={lineBorder}>Sold out for now</span>
        ) : ctx?.enabled ? (
          <button type="button" disabled={busy} onClick={() => void add()} className="an-btn flex min-h-14 cursor-pointer items-center justify-center rounded-full text-base font-bold disabled:opacity-60" style={accentBg}>
            {busy ? "Adding…" : groups.length > 0 ? `Add to basket · ${money(Math.round(unitPrice * quantity))}` : "Add to basket"}
          </button>
        ) : (
          <span className="flex min-h-14 items-center justify-center rounded-full border-[1.5px] px-4 text-center text-sm font-semibold" style={lineBorder}>The basket works on your live website</span>
        )}
        {(chatHref || askHref) && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold">
            {chatHref && <a href={chatHref} className="no-underline" style={{ color: "var(--an-act)" }}>Ask us on Rezlify</a>}
            {askHref && <a href={askHref} target="_blank" rel="noopener noreferrer" className="no-underline" style={muted}>{chatHref ? "or WhatsApp" : "Or ask us on WhatsApp"} ↗</a>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------- panel ---------------------------------- */

/** The product's picture beside its line in the basket; its first letter when it has none. */
function LinePhoto({ src, name }: { src?: string | null; name: string }) {
  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border text-xl font-extrabold md:size-[72px]" style={{ background: "var(--an-card)", color: "var(--an-mu)", ...lineBorder }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" loading="lazy" className="size-full object-cover" /> : name.trim().charAt(0).toUpperCase()}
    </div>
  );
}

function Panel({ site, slots, basket, setBasket, onClose }: { site: string; slots?: boolean; basket: Basket; setBasket: (b: Basket) => void; onClose: () => void }) {
  const [view, setView] = useState<View>("basket");
  const [placed, setPlaced] = useState<{ order: PlacedOrder | null; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const popup = usePayPopup();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const kitchen = basket.kitchen;
  const closed = !!kitchen && !kitchen.open;
  const minimum = kitchen?.minimum ?? null;
  const short = minimum !== null && basket.subtotal < minimum;
  const gate = closed ? (kitchen?.message ?? "We are closed right now.") : short ? `The minimum order is ${money(minimum ?? 0)}. Add ${money((minimum ?? 0) - basket.subtotal)} more.` : "";

  async function change(work: () => Promise<Basket>) {
    setBusy(true);
    setError("");
    try {
      setBasket(await work());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Your basket">
      <button type="button" aria-label="Close basket" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-[460px] flex-col overflow-y-auto border-l" style={{ background: "var(--an-bg)", color: "var(--an-tx)", ...lineBorder }}>
        <div className="flex items-center justify-between gap-3 border-b p-4 md:p-5" style={lineBorder}>
          <h2 className="an-big m-0 text-[34px] leading-none">{view === "checkout" ? "Checkout" : view === "done" ? "Thank you" : view === "pay" ? "Payment" : "Basket"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-11 items-center justify-center rounded-full border-[1.5px] text-xl" style={lineBorder}>×</button>
        </div>

        {view === "basket" && (
          <div className="flex flex-1 flex-col p-4 md:p-5">
            {basket.lines.length === 0 ? (
              <p className="m-0 text-[15px]" style={muted}>Your basket is empty.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0">
                {basket.lines.map((line) => (
                  <li key={line.id} className="flex flex-col gap-2 border-b py-4" style={lineBorder}>
                    <div className="flex items-start gap-3">
                      <LinePhoto src={line.image} name={line.name} />
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-bold">{line.name}</div>
                        {line.variant && <div className="text-[13px]" style={muted}>{line.variant}</div>}
                        {line.choices && line.choices.length > 0 && <div className="text-[13px]" style={muted}>{choiceText(line.choices)}</div>}
                        {line.note && <div className="text-[13px] italic" style={muted}>“{line.note}”</div>}
                        {!line.inStock && <div className="text-[13px] font-bold" style={{ color: "var(--an-act)" }}>Not enough in stock. Lower the amount.</div>}
                      </div>
                      <strong>{money(line.lineTotal)}</strong>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button type="button" aria-label="Less" disabled={busy} className="flex size-10 items-center justify-center rounded-full border-[1.5px] text-lg" style={lineBorder} onClick={() => void change(() => (line.quantity - line.quantityStep < line.minQuantity - 1e-9 ? removeLine(site, line.id) : setLineQuantity(site, line.id, round(line.quantity - line.quantityStep))))}>−</button>
                      <span className="min-w-16 text-center text-[15px] font-semibold">{line.quantityLabel}</span>
                      <button type="button" aria-label="More" disabled={busy} className="flex size-10 items-center justify-center rounded-full border-[1.5px] text-lg" style={lineBorder} onClick={() => void change(() => setLineQuantity(site, line.id, round(line.quantity + line.quantityStep)))}>+</button>
                      <button type="button" disabled={busy} className="ml-auto text-[13px] font-semibold underline" style={muted} onClick={() => void change(() => removeLine(site, line.id))}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {error && <p role="alert" className="mt-3 text-sm font-semibold" style={{ color: "var(--an-act)" }}>{error}</p>}
            <div className="mt-auto flex flex-col gap-3 pt-5">
              <div className="flex items-center justify-between text-lg"><span style={muted}>Total</span><strong>{money(basket.subtotal)}</strong></div>
              {gate && basket.lines.length > 0 && <p role="status" className="m-0 text-sm font-semibold" style={{ color: "var(--an-act)" }}>{gate}</p>}
              <button type="button" disabled={busy || basket.lines.length === 0 || basket.lines.some((l) => !l.inStock) || !!gate} onClick={() => setView("checkout")} className="an-btn flex min-h-14 cursor-pointer items-center justify-center rounded-full text-base font-bold disabled:opacity-50" style={accentBg}>
                Checkout
              </button>
              <button type="button" onClick={onClose} className="text-center text-sm font-semibold underline" style={muted}>Keep shopping</button>
              <a href="/shop/order" className="text-center text-sm font-semibold no-underline" style={muted}>Already ordered? Check your order</a>
            </div>
          </div>
        )}

        {view === "checkout" && (
          <CheckoutForm
            total={basket.subtotal}
            online={!!basket.onlinePayment}
            cardFeePayer={basket.cardFeePayer}
            delivery={basket.delivery}
            earliestOn={basket.earliestOn ?? null}
            slots={slots}
            onBack={() => setView("basket")}
            onPlace={async (data) => {
              const result = await placeOrder(site, data);
              // Paying online: Paystack opens on top of the page. Once paid, they land on their order page.
              if (result.paymentUrl && result.order) {
                setPlaced(result);
                setBasket(EMPTY_BASKET);
                setView("pay");
                await popup.pay(result.paymentUrl, `/shop/order?code=${encodeURIComponent(result.order.code)}`);
                return;
              }
              setPlaced(result);
              setBasket(EMPTY_BASKET);
              setView("done");
            }}
          />
        )}

        {view === "pay" && (
          <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
            <p className="m-0 text-base leading-[1.6]">Order <strong>{placed?.order?.code}</strong> is waiting for your payment.</p>
            <PayWaiting popup={popup} style={accentBg} />
          </div>
        )}

        {view === "done" && (
          <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
            <p className="m-0 text-base leading-[1.6]">{placed?.message ?? "Order received."}</p>
            {placed?.order && (
              <>
                <div className="rounded-[18px] border p-4" style={{ background: "var(--an-card)", ...lineBorder }}>
                  <div className="text-xs font-bold tracking-[.1em]" style={{ color: "var(--an-act)" }}>YOUR ORDER CODE</div>
                  <div className="an-big mt-1 text-[44px] leading-none">{placed.order.code}</div>
                  <p className="mb-0 mt-2 text-[13px]" style={muted}>Keep this code. Quote it if you contact us about your order.</p>
                </div>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[15px]">
                  {placed.order.items.map((item, i) => (
                    <li key={i} className="flex justify-between gap-3"><span>{item.name}{item.variant ? ` · ${item.variant}` : ""}{item.choices && item.choices.length > 0 ? ` · ${choiceText(item.choices)}` : ""} × {item.quantityLabel}{item.note ? <em className="block text-[13px]" style={muted}>“{item.note}”</em> : null}</span><span>{money(item.lineTotal)}</span></li>
                  ))}
                </ul>
                {placed.order.neededOn && <div className="flex justify-between text-[15px]"><span style={muted}>Needed on</span><strong>{dayText(placed.order.neededOn)}</strong></div>}
                {placed.order.deliverySlotLabel && <div className="flex justify-between text-[15px]"><span style={muted}>Delivery time</span><strong>{placed.order.deliverySlotLabel}</strong></div>}
                {(placed.order.deliveryFee ?? 0) > 0 && <div className="flex justify-between text-[15px]"><span style={muted}>Delivery</span><span>{money(placed.order.deliveryFee ?? 0)}</span></div>}
                <div className="flex justify-between text-lg"><span style={muted}>Total</span><strong>{money(placed.order.total ?? placed.order.subtotal)}</strong></div>
                {(placed.order.payRider ?? 0) > 0 && <p className="m-0 text-[14px] font-semibold">Please have {money(placed.order.payRider ?? 0)} ready for the rider.</p>}
              </>
            )}
            <a href="/shop/order" className="text-center text-sm font-semibold underline" style={muted}>Check on this order later</a>
            <button type="button" onClick={onClose} className="an-btn mt-auto flex min-h-14 cursor-pointer items-center justify-center rounded-full text-base font-bold" style={accentBg}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** The times of day a customer can choose for a delivery. The keys match the API. */
const DELIVERY_SLOTS = [
  { key: "morning", label: "Morning", hours: "8am to 12pm" },
  { key: "afternoon", label: "Afternoon", hours: "12pm to 4pm" },
  { key: "evening", label: "Evening", hours: "4pm to 8pm" },
];

function CheckoutForm({ total, online, cardFeePayer, delivery, earliestOn, slots, onBack, onPlace }: { total: number; online: boolean; cardFeePayer?: "business" | "customer"; delivery?: DeliveryRules | null; earliestOn?: string | null; slots?: boolean; onBack: () => void; onPlace: (data: Parameters<typeof placeOrder>[1]) => Promise<void> }) {
  const [form, setForm] = useState({ customer_name: "", phone: "", email: "", delivery_method: "pickup" as "pickup" | "delivery", address: "", delivery_area: "", note: "", needed_on: "", delivery_slot: "", website: "" });
  const rules: DeliveryRules = delivery ?? { enabled: true, flatFee: null, areas: [], feePay: "online", eta: "" };
  const hasAreas = rules.areas.length > 0;
  // null: the customer still has to choose an area before the fee is known.
  const fee: number | null = form.delivery_method !== "delivery" ? 0 : hasAreas ? (form.delivery_area === "other" ? rules.flatFee : (rules.areas.find((a) => a.name === form.delivery_area)?.fee ?? null)) : (rules.flatFee ?? 0);
  const feeOnline = rules.feePay === "online" && (fee ?? 0) > 0;
  const goods = total + (feeOnline ? (fee ?? 0) : 0);
  // Paying online, the customer covers Paystack's charge when the business asked for that.
  const cardFee = online && cardFeePayer === "customer" ? cardFeeOn(goods) : 0;
  const payNow = goods + cardFee;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.customer_name.trim()) return setError("Tell us your name.");
    if (!form.phone.trim()) return setError("Give a phone number we can reach you on.");
    if (online && !form.email.trim()) return setError("Enter your email. Your payment receipt is sent there.");
    if (form.delivery_method === "delivery" && hasAreas && !form.delivery_area) return setError("Choose where we are delivering to.");
    if (form.delivery_method === "delivery" && !form.address.trim()) return setError("Tell us where to deliver it.");
    if (slots && form.delivery_method === "delivery" && !form.delivery_slot) return setError("Choose a delivery time.");
    if (earliestOn && !form.needed_on) return setError("Choose the date you need it.");
    if (earliestOn && form.needed_on < earliestOn) return setError(`The earliest date is ${dayText(earliestOn)}.`);
    setError("");
    setBusy(true);
    try {
      await onPlace({
        customer_name: form.customer_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        delivery_method: form.delivery_method,
        address: form.delivery_method === "delivery" ? form.address.trim() : undefined,
        delivery_area: form.delivery_method === "delivery" && hasAreas ? form.delivery_area : undefined,
        note: form.note.trim() || undefined,
        needed_on: earliestOn ? form.needed_on : undefined,
        delivery_slot: slots && form.delivery_method === "delivery" ? form.delivery_slot : undefined,
        website: form.website,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order. Please try again.");
      setBusy(false);
    }
  }

  const border = { borderColor: "var(--an-line)", color: "var(--an-tx)" } as const;

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-3.5 p-4 md:p-5">
      <label className="block"><span className="mb-1 block text-[13px] font-semibold">Your name</span><input className={input} style={border} autoComplete="name" value={form.customer_name} maxLength={80} onChange={set("customer_name")} /></label>
      <label className="block"><span className="mb-1 block text-[13px] font-semibold">Phone number</span><input className={input} style={border} type="tel" autoComplete="tel" inputMode="tel" placeholder="0803 123 4567" value={form.phone} maxLength={20} onChange={set("phone")} /></label>
      <label className="block"><span className="mb-1 block text-[13px] font-semibold">{online ? "Email (for your receipt)" : "Email (optional)"}</span><input className={input} style={border} type="email" autoComplete="email" value={form.email} maxLength={160} onChange={set("email")} /></label>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1.5 text-[13px] font-semibold">How would you like to get it?</legend>
        <div className="flex gap-2">
          {(rules.enabled ? (["pickup", "delivery"] as const) : (["pickup"] as const)).map((m) => (
            <button key={m} type="button" aria-pressed={form.delivery_method === m} onClick={() => setForm({ ...form, delivery_method: m })} className={cn("min-h-12 flex-1 cursor-pointer rounded-full border-[1.5px] text-[15px] font-semibold")} style={form.delivery_method === m ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : { borderColor: "var(--an-line)" }}>
              {m === "pickup" ? "I will pick up" : "Deliver to me"}
            </button>
          ))}
        </div>
        {!rules.enabled && <p className="mb-0 mt-2 text-[13px]" style={muted}>This shop does not deliver. You can pick up your order.</p>}
      </fieldset>

      {form.delivery_method === "delivery" && (
        <>
          {hasAreas && (
            <label className="block"><span className="mb-1 block text-[13px] font-semibold">Where are we delivering to?</span>
              <select className={input} style={border} value={form.delivery_area} onChange={(e) => setForm({ ...form, delivery_area: e.target.value })}>
                <option value="">Choose an area</option>
                {rules.areas.map((a) => <option key={a.name} value={a.name}>{a.name} · {a.fee > 0 ? money(a.fee) : "Free"}</option>)}
                {rules.flatFee !== null && <option value="other">Somewhere else · {rules.flatFee > 0 ? money(rules.flatFee) : "Free"}</option>}
              </select>
            </label>
          )}
          <label className="block"><span className="mb-1 block text-[13px] font-semibold">Delivery address</span><textarea className={cn(input, "min-h-20 py-3")} style={border} value={form.address} maxLength={300} onChange={set("address")} /></label>
          {slots && (
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-1.5 text-[13px] font-semibold">Delivery time</legend>
              <div className="grid grid-cols-3 gap-2">
                {DELIVERY_SLOTS.map((s) => (
                  <button key={s.key} type="button" aria-pressed={form.delivery_slot === s.key} onClick={() => setForm({ ...form, delivery_slot: s.key })} className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-[14px] border-[1.5px] px-1 text-[14px] font-semibold" style={form.delivery_slot === s.key ? { background: "var(--an-btn)", color: "var(--an-btnt)", borderColor: "var(--an-btn)" } : { borderColor: "var(--an-line)" }}>
                    {s.label}
                    <span className="text-[11px] font-normal opacity-80">{s.hours}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {rules.eta && <p className="m-0 text-[13px]" style={muted}>Delivery usually takes: {rules.eta}.</p>}
        </>
      )}
      {earliestOn && (
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Date you need it</span>
          <input type="date" required className={input} style={border} min={earliestOn} value={form.needed_on} onChange={set("needed_on")} />
          <span className="mt-1 block text-[12px]" style={muted}>The earliest is {dayText(earliestOn)}, because something in your basket is made to order.</span>
        </label>
      )}
      <label className="block"><span className="mb-1 block text-[13px] font-semibold">Anything we should know? (optional)</span><textarea className={cn(input, "min-h-16 py-3")} style={border} value={form.note} maxLength={500} onChange={set("note")} /></label>

      {/* Hidden from people; robots fill it in and are quietly ignored. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} /></label>
      </div>

      <p className="m-0 text-[13px]" style={muted}>{online ? "You will pay securely with Paystack on the next page. Cards, bank transfer and USSD work." : "You pay the business when they confirm your order. Nothing is charged here."}</p>
      {error && <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--an-act)" }}>{error}</p>}

      <div className="mt-auto flex flex-col gap-3 pt-2">
        {form.delivery_method === "delivery" && (
          <div className="flex items-center justify-between text-[15px]">
            <span style={muted}>Delivery{fee !== null && fee > 0 && !feeOnline ? " (you pay the rider)" : ""}</span>
            <span>{fee === null ? "Choose an area" : fee > 0 ? money(fee) : "Free"}</span>
          </div>
        )}
        {cardFee > 0 && (
          <div className="flex items-center justify-between text-[15px]">
            <span style={muted}>Card fee</span>
            <span>{money(cardFee)}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-lg"><span style={muted}>{form.delivery_method === "delivery" && fee !== null && fee > 0 && !feeOnline ? "Total now" : "Total"}</span><strong>{money(payNow)}</strong></div>
        <button type="submit" disabled={busy} className="an-btn flex min-h-14 cursor-pointer items-center justify-center rounded-full text-base font-bold disabled:opacity-60" style={accentBg}>{busy ? (online ? "Taking you to pay…" : "Placing order…") : online ? `Pay ${money(payNow)}` : "Place order"}</button>
        <button type="button" onClick={onBack} className="text-center text-sm font-semibold underline" style={muted}>Back to basket</button>
      </div>
    </form>
  );
}
