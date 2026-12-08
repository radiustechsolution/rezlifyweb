"use client";

import { call, json } from "./site-builder";

/** The owner's website orders. Money is in kobo. */
export type OrderStatus = "new" | "confirmed" | "completed" | "cancelled";

export type SiteOrderItem = { name: string; variant: string | null; quantityLabel: string; unitPrice: number; lineTotal: number };

export type SiteOrder = {
  id: string;
  code: string;
  status: OrderStatus;
  paymentStatus: string;
  deliveryMethod: "pickup" | "delivery";
  subtotal: number;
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
