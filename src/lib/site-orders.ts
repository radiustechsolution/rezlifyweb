"use client";

import { call, json } from "./site-builder";

/** The owner's website orders. Money is in kobo. */
export type OrderStatus = "new" | "confirmed" | "completed" | "cancelled";

export type SiteOrderItem = { name: string; variant: string | null; choices?: { group: string; name: string; delta: number }[]; note?: string | null; quantityLabel: string; unitPrice: number; lineTotal: number };

export type SiteOrder = {
  id: string;
  code: string;
  status: OrderStatus;
  paymentStatus: string;
  deliveryMethod: "pickup" | "delivery";
  subtotal: number;
  deliveryFee: number;
  deliveryArea: string | null;
  deliveryFeeOnline: boolean;
  /** What is paid with the order: the goods plus a delivery fee paid online. */
  total: number;
  /** What the customer still pays the rider. */
  payRider: number;
  deliveryEta: string | null;
  /** The date the customer needs it, as YYYY-MM-DD. */
  neededOn?: string | null;
  /** "Morning", "Afternoon" or "Evening", when the customer chose a delivery time. */
  deliverySlotLabel?: string | null;
  dispatchedAt: string | null;
  riderName: string | null;
  riderPhone: string | null;
  createdAt: string;
  items: SiteOrderItem[];
  customerName: string;
  phone: string;
  email: string | null;
  address: string | null;
  note: string | null;
  next: OrderStatus[];
  earnings: { youReceive: number; rezlifyFee: number; paymentFee: number; payoutStatus: string; releaseAt: string | null } | null;
};

export type OrderPage = {
  data: SiteOrder[];
  meta: { page: number; lastPage: number; total: number };
  counts: Partial<Record<OrderStatus, number>>;
};

export const STATUS_LABELS: Record<OrderStatus, string> = { new: "New", confirmed: "Confirmed", completed: "Done", cancelled: "Cancelled" };

export const fetchOrders = (status: OrderStatus | "all", page = 1) => {
  const query = new URLSearchParams();
  if (status !== "all") query.set("status", status);
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return call<OrderPage>(`/api/me/site/orders${qs ? `?${qs}` : ""}`);
};

export const moveOrder = (id: string, status: OrderStatus) => call<{ data: SiteOrder }>(`/api/me/site/orders/${id}`, json("PATCH", { status })).then((r) => r.data);

/** How the shop delivers. Fees are kobo. */
export type DeliverySettings = { enabled: boolean; flatFee: number | null; areas: { name: string; fee: number }[]; feePay: "online" | "rider"; eta: string };

export const fetchDelivery = () => call<{ data: DeliverySettings }>("/api/me/site/delivery").then((r) => r.data);

export const saveDelivery = (d: DeliverySettings) =>
  call<{ data: DeliverySettings }>("/api/me/site/delivery", json("PUT", { enabled: d.enabled, flat_fee: d.flatFee, areas: d.areas, fee_pay: d.feePay, eta: d.eta })).then((r) => r.data);

/** Marks a confirmed delivery order as out for delivery. Sending it again only changes the rider. */
export const dispatchOrder = (id: string, rider: { name: string; phone: string }) =>
  call<{ data: SiteOrder }>(`/api/me/site/orders/${id}`, json("PATCH", { dispatch: true, rider_name: rider.name.trim() || null, rider_phone: rider.phone.trim() || null })).then((r) => r.data);

/** When the shop takes orders. Money is in kobo; times are Nigerian time, "HH:MM". */
export type KitchenDay = { open: boolean; from: string; to: string };
export const KITCHEN_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type KitchenDayKey = (typeof KITCHEN_DAYS)[number];
export type KitchenStatus = { open: boolean; reason: "paused" | "hours" | null; message: string | null; opens: string | null; minimum: number | null };
export type KitchenSettings = { hoursOn: boolean; days: Record<KitchenDayKey, KitchenDay>; paused: boolean; pausedMessage: string; minimum: number | null; status: KitchenStatus };

export const fetchKitchen = () => call<{ data: KitchenSettings }>("/api/me/site/kitchen").then((r) => r.data);

export const saveKitchen = (k: { hoursOn: boolean; days: Record<KitchenDayKey, KitchenDay>; paused: boolean; pausedMessage: string; minimumNaira: number | null }) =>
  call<{ data: KitchenSettings }>("/api/me/site/kitchen", json("PUT", { hours_on: k.hoursOn, days: k.days, paused: k.paused, paused_message: k.pausedMessage, minimum_naira: k.minimumNaira })).then((r) => r.data);

export const pauseKitchen = (paused: boolean, message?: string) =>
  call<{ data: KitchenSettings }>("/api/me/site/kitchen/pause", json("POST", { paused, ...(message !== undefined ? { message } : {}) })).then((r) => r.data);
