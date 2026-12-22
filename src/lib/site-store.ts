"use client";

import { camelKeys } from "./camel";

/** A visitor's basket and checkout on a business website. Money is in kobo. */
export type BasketLine = {
  id: number;
  productId: number;
  name: string;
  variant: string | null;
  quantity: number;
  quantityLabel: string;
  /** The product's main photo, when it has one. */
  image?: string | null;
  unitPrice: number;
  lineTotal: number;
  inStock: boolean;
  minQuantity: number;
  quantityStep: number;
  /** What was picked on this line, and the customer's note. */
  choices?: { group: string; name: string; delta: number }[];
  note?: string | null;
};

/** How this shop delivers: fees are kobo. With areas the customer picks one; "other" uses the flat fee when there is one. */
export type DeliveryRules = { enabled: boolean; flatFee: number | null; areas: { name: string; fee: number }[]; feePay: "online" | "rider"; eta: string };

export type KitchenNow = { open: boolean; reason: "paused" | "hours" | null; message: string | null; opens: string | null; minimum: number | null };
export type Basket = { lines: BasketLine[]; count: number; subtotal: number; onlinePayment?: boolean; cardFeePayer?: "business" | "customer"; delivery?: DeliveryRules | null; kitchen?: KitchenNow | null; leadDays?: number; earliestOn?: string | null };
export const EMPTY_BASKET: Basket = { lines: [], count: 0, subtotal: 0 };

export type PlacedOrder = { code: string; status: string; subtotal: number; total?: number; deliveryFee?: number; payRider?: number; deliveryEta?: string | null; neededOn?: string | null; deliverySlotLabel?: string | null; deliveryMethod: "pickup" | "delivery"; items: { name: string; variant: string | null; choices?: { group: string; name: string; delta: number }[]; note?: string | null; quantityLabel: string; lineTotal: number }[] };

export type CheckoutInput = { customer_name: string; phone: string; email?: string; delivery_method: "pickup" | "delivery"; address?: string; delivery_area?: string; note?: string; needed_on?: string; delivery_slot?: string; website?: string };

export class StoreError extends Error {
  constructor(message: string, public status = 0) {
    super(message);
  }
}

const key = (site: string) => `rz_basket_${site}`;

/** Light per-visitor convenience: if storage is blocked the basket simply won't be remembered. */
export const readToken = (site: string): string | null => {
  try {
    return window.localStorage.getItem(key(site));
  } catch {
    return null;
  }
};
export const saveToken = (site: string, token: string | null) => {
  try {
    if (token) window.localStorage.setItem(key(site), token);
    else window.localStorage.removeItem(key(site));
  } catch {
    // Not remembered; the basket still works for this visit.
  }
};

async function call<T>(site: string, path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = readToken(site);
  let res: Response;
  try {
    res = await fetch(`/api/site-store/${site}/${path}`, {
      method: init.method ?? "GET",
      headers: { Accept: "application/json", ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { "X-Basket-Token": token } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new StoreError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new StoreError(Object.values(errors)[0]?.[0] ?? body?.message ?? "Something went wrong. Please try again.", res.status);
  }
  return camelKeys<T>(body);
}

export async function fetchBasket(site: string): Promise<Basket> {
  try {
    return (await call<{ data: Basket }>(site, "basket")).data;
  } catch (e) {
    if (e instanceof StoreError && e.status === 404) return EMPTY_BASKET;
    throw e;
  }
}

export async function addToBasket(site: string, input: { product_id: number; variant_id?: number | null; quantity: number; choices?: number[]; note?: string }): Promise<Basket> {
  const r = await call<{ data: Basket; token: string }>(site, "basket/items", { method: "POST", body: input });
  if (r.token) saveToken(site, r.token);
  return r.data;
}

export const setLineQuantity = (site: string, lineId: number, quantity: number) =>
  call<{ data: Basket }>(site, `basket/items/${lineId}`, { method: "PATCH", body: { quantity } }).then((r) => r.data);

export const removeLine = (site: string, lineId: number) => call<{ data: Basket }>(site, `basket/items/${lineId}`, { method: "DELETE" }).then((r) => r.data);

export type PlacedResult = { order: PlacedOrder | null; message: string; paymentUrl: string | null };

/** The last order this visitor placed here, so they can be shown it when they come back from paying. */
const lastKey = (site: string) => `rz_last_order_${site}`;
export const readLastOrder = (site: string): { code: string; phone: string } | null => {
  try {
    const raw = window.localStorage.getItem(lastKey(site));
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed.code === "string" && typeof parsed.phone === "string" ? parsed : null;
  } catch {
    return null;
  }
};
const saveLastOrder = (site: string, code: string, phone: string) => {
  try {
    window.localStorage.setItem(lastKey(site), JSON.stringify({ code, phone }));
  } catch {
    // They can still look the order up with the code.
  }
};

export async function placeOrder(site: string, input: CheckoutInput): Promise<PlacedResult> {
  const r = await call<{ data?: PlacedOrder; payment?: { url: string }; message: string }>(site, "checkout", { method: "POST", body: input });
  saveToken(site, null);
  if (r.data?.code) saveLastOrder(site, r.data.code, input.phone);
  return { order: r.data ?? null, message: r.message, paymentUrl: r.payment?.url ?? null };
}

/** What a customer sees when they look up an order with its code and their phone number. */
export type LookedUpOrder = { code: string; status: "new" | "confirmed" | "completed" | "cancelled"; paymentStatus: string; deliveryMethod: "pickup" | "delivery"; subtotal: number; deliveryFee?: number; deliveryArea?: string | null; deliveryFeeOnline?: boolean; total?: number; payRider?: number; deliveryEta?: string | null; neededOn?: string | null; deliverySlotLabel?: string | null; dispatchedAt?: string | null; riderName?: string | null; riderPhone?: string | null; createdAt: string; items: { name: string; variant: string | null; choices?: { group: string; name: string; delta: number }[]; note?: string | null; quantityLabel: string; lineTotal: number }[] };

export const lookUpOrder = (site: string, code: string, phone: string) =>
  call<{ data: LookedUpOrder }>(site, `orders/${encodeURIComponent(code.trim().toUpperCase())}?phone=${encodeURIComponent(phone.trim())}`).then((r) => r.data);

export type EnquiryInput = { name: string; phone?: string; email?: string; service?: string; wanted_on?: string; wanted_time?: string; details?: string; website?: string };

/** A visitor writes to the business from its website. The business is emailed. */
export const sendEnquiry = (site: string, input: EnquiryInput) => call<{ message: string }>(site, "enquiries", { method: "POST", body: input }).then((r) => r.message);
