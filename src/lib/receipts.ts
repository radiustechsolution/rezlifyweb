import type { BookingStatus } from "@/lib/bookings";
import type { OrderStatus } from "@/lib/orders";

/**
 * Receipts and the public receipt check. Amounts here are whole naira
 * (unlike the rest of lib/orders.ts, which uses kobo).
 */

/** A Buy now receipt, for the buyer or the seller. */
export type OrderReceipt = {
  reference: string;
  status: OrderStatus;
  viewer: "buyer" | "seller";
  item: { title: string | null; slug: string | null; id: string | null };
  quantity: number;
  seller: { name: string | null; shopSlug: string | null; place: string };
  buyer: { name: string | null };
  delivery: string;
  paid: number;
  fee: number | null;
  processorFee?: number | null;
  sellerAmount: number | null;
  refunded: number | null;
  paidAt: string | null;
  handedOverAt: string | null;
  completedAt: string | null;
  paidOutAt: string | null;
  refundedAt: string | null;
  verifyCode: string;
  verifyUrl: string;
};

type Checked = { reference: string; paid: number; refunded: number | null; paidAt: string | null; completedAt: string | null; refundedAt: string | null; checkedAt: string };

/** What anyone sees when they check a receipt code: enough to compare, nothing private. */
export type VerifiedReceipt =
  | (Checked & {
      kind: "booking";
      status: BookingStatus;
      trade: string;
      artisan: { name: string | null; slug: string | null; place: string };
      customer: string | null;
    })
  | (Checked & {
      kind: "order";
      status: OrderStatus;
      item: string | null;
      quantity: number;
      seller: { name: string | null; shopSlug: string | null; place: string };
      buyer: string | null;
    });

type Tone = "wait" | "good" | "off";

/** How an order's status reads to someone checking its receipt (neither side's view). */
export const orderStatusLabel: Record<OrderStatus, { text: string; tone: Tone }> = {
  pending_payment: { text: "Waiting for payment", tone: "wait" },
  paid: { text: "Paid, money held", tone: "good" },
  handed_over: { text: "Handed over, money held", tone: "good" },
  confirmed: { text: "Completed", tone: "good" },
  released: { text: "Completed", tone: "good" },
  disputed: { text: "Problem reported", tone: "wait" },
  refunded: { text: "Refunded", tone: "off" },
  cancelled: { text: "Cancelled", tone: "off" },
};

/** "rezlify.com" from the verify link, for people typing it in. */
export function verifyHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "rezlify.com";
  }
}
