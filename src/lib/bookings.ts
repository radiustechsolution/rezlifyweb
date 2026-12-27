import type { ServiceMode } from "@/lib/trades";

/** One trade-specific question on the booking form (the API decides these). */
export type BookingField = {
  key: string;
  label: string;
  type: "select" | "text" | "number" | "textarea";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  min?: number;
  max?: number;
  hint?: string;
  /** Only asked when another answer matches, e.g. { measure: "I'll send my measurements" }. */
  showIf?: Record<string, string>;
};

export type TradeForm = {
  note: { label: string; placeholder: string };
  photos: { label: string; max: number };
  when: { type: "date" | "datetime"; label: string };
  fields: BookingField[];
};

/** GET /api/shops/{slug}/booking-form */
export type BookingFormData = {
  shop: {
    slug: string;
    name: string;
    ownerId: string;
    city: string | null;
    state: string | null;
    coverUrl: string | null;
    modes: ServiceMode[];
    travelKm: number | null;
    address: string | null;
  };
  trades: { slug: string; name: string; form: TradeForm }[];
  answerWithinHours: number;
};

export type BookingStatus =
  | "requested"
  | "accepted"
  | "quoted"
  | "paid"
  | "disputed"
  | "completed"
  | "refunded"
  | "declined"
  | "cancelled"
  | "expired";

/** The artisan's price. Amounts in naira. fee and artisanAmount only reach the artisan. */
export type BookingInvoice = {
  items: { label: string; amount: number }[];
  note: string | null;
  total: number;
  /** Bank/payment charge the customer pays on top. */
  charge: number;
  customerTotal: number;
  fee: number | null;
  /** Paystack's charge, when the artisan covers it. */
  processorFee?: number | null;
  artisanAmount: number | null;
  sentAt: string | null;
};

/**
 * What a quote covers, by when. Professionals always add these; once the customer agrees by
 * paying, the quote and its terms are the agreement between them.
 */
export type BookingTerms = {
  scope: string | null;
  deliverables: string[];
  /** "2026-12-01" */
  dueOn: string | null;
  /** Rounds of changes included; null when not said. */
  revisions: number | null;
  excluded: string | null;
  acceptedAt: string | null;
  /** Paid, not handed over, and the date has passed. */
  overdue: boolean;
};

/** Work handed over online. File links download straight from the API and work for 2 hours. */
export type BookingDelivery = {
  id: number;
  number: number;
  message: string | null;
  links: string[];
  files: { id: number; name: string; size: number; url: string }[];
  status: "submitted" | "accepted" | "changes_requested";
  /** What the customer asked to change. */
  response: string | null;
  respondedAt: string | null;
  createdAt: string | null;
};

/** POST /api/bookings/{id}/upload-url : where the browser uploads delivery files (30 minutes). */
export type DeliveryUploadUrl = { url: string; expiresAt: string; maxFiles: number; maxFileMb: number; extensions: string[] };

/** Where the customer transfers to, while the invoice waits to be paid. */
export type BookingPaymentAccount = {
  /** "paystack": paid in Paystack's window. "transfer": into the account below. */
  method?: "paystack" | "transfer";
  payUrl?: string | null;
  accountNumber: string;
  bankName: string;
  accountName: string;
  amount: number;
  expiresAt: string | null;
};

export type BookingDispute = {
  reason: string;
  description: string;
  status: string;
  outcome: "refund" | "release" | "split" | null;
  note: string | null;
};

export const disputeReasons: { id: string; label: string }[] = [
  { id: "not_done", label: "The job wasn't done" },
  { id: "poor_work", label: "The work was poor or unfinished" },
  { id: "not_as_agreed", label: "It wasn't what we agreed" },
  { id: "damage", label: "Something was damaged" },
  { id: "other", label: "Something else" },
];

export type Booking = {
  id: string;
  reference: string;
  status: BookingStatus;
  trade: { slug: string; name: string };
  /** Bought as a package: already priced, no request to answer. */
  fromPackage?: boolean;
  mode: ServiceMode;
  details: { key: string; label: string; value: string | number }[];
  note: string;
  whenType: "date" | "datetime";
  /** Lagos local time as chosen: "2026-11-21" or "2026-11-21T14:30". */
  wantedAt: string;
  address: string | null;
  landmark: string | null;
  reply: string | null;
  photos: { url: string; width: number | null; height: number | null }[];
  createdAt: string;
  expiresAt: string | null;
  respondedAt: string | null;
  viewer: "customer" | "artisan";
  /** The booking's chat, once someone has opened it. */
  conversationId: number | null;
  shop: { slug: string; name: string; coverUrl: string | null; place: string; address: string | null };
  customer: { id: string; name: string; avatarUrl: string | null; isVerified: boolean };
  invoice: BookingInvoice | null;
  terms: BookingTerms | null;
  /** Professionals must add terms to their quote. */
  termsRequired: boolean;
  payment: BookingPaymentAccount | null;
  deliveries: BookingDelivery[];
  /** Rounds of changes the customer has asked for, and how many the agreement allows. */
  changes: { used: number; allowed: number };
  paidAt: string | null;
  doneAt: string | null;
  /** When the artisan gets paid automatically if nobody reports a problem. */
  releaseAt: string | null;
  completedAt: string | null;
  refundedAmount: number | null;
  dispute: BookingDispute | null;
  /** The customer's review of the finished job. */
  review: {
    id: number;
    rating: number;
    comment: string | null;
    photos: { url: string; width: number | null; height: number | null }[];
    reply: string | null;
    createdAt: string | null;
    editableUntil: string | null;
  } | null;
  can: {
    /** Old "Accept" step: no longer shown (talking or quoting answers a request). */
    accept: boolean;
    /** Open the booking's chat (for the artisan, this answers a new request). */
    discuss: boolean;
    /** Start or schedule a video meeting about the booking. */
    meet: boolean;
    decline: boolean;
    cancel: boolean;
    invoice: boolean;
    pay: boolean;
    done: boolean;
    confirm: boolean;
    dispute: boolean;
    refund: boolean;
    receipt: boolean;
    /** Provider: hand over the work (files and links). */
    deliver: boolean;
    /** Customer: ask for a change to the latest delivery. */
    requestChanges: boolean;
    /** Either side: the agreement, once the terms were agreed and paid. */
    contract: boolean;
    /** Customer: write the review, or change it (for 7 days). */
    review: boolean;
    /** Artisan: reply to the review (once). */
    reply: boolean;
  };
};

/** GET /api/bookings/{id}/receipt. Amounts in naira; fee and artisanAmount for the artisan only. */
export type BookingReceipt = {
  reference: string;
  status: BookingStatus;
  viewer: "customer" | "artisan";
  trade: string;
  artisan: { name: string | null; slug: string | null; place: string };
  customer: { name: string | null };
  items: { label: string; amount: number }[];
  total: number;
  charge: number;
  paid: number;
  fee: number | null;
  /** Paystack's charge, when the artisan covers it. */
  processorFee?: number | null;
  artisanAmount: number | null;
  refunded: number | null;
  paidAt: string | null;
  completedAt: string | null;
  refundedAt: string | null;
  /** The code printed on the receipt, e.g. RZK-7KQ2M9-H4QX8MZT, and the page that checks it. */
  verifyCode: string;
  verifyUrl: string;
};

/** GET /api/bookings/{id}/contract. Amounts in naira; fee and providerAmount for the provider only. */
export type BookingContract = {
  reference: string;
  status: BookingStatus;
  viewer: "customer" | "provider";
  service: string;
  mode: ServiceMode;
  provider: { business: string | null; slug: string | null; name: string | null; place: string };
  customer: { name: string | null };
  terms: BookingTerms;
  items: { label: string; amount: number }[];
  note: string | null;
  total: number;
  charge: number;
  customerTotal: number;
  fee: number | null;
  processorFee?: number | null;
  providerAmount: number | null;
  quotedAt: string | null;
  acceptedAt: string;
  paidAt: string | null;
  doneAt: string | null;
  completedAt: string | null;
  refundedAt: string | null;
  /** Hours the customer has to report a problem once the work is marked done. */
  releaseHours: number;
};

/** "Tue 1 Dec 2026" from "2026-12-01". */
export function dueLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "₦15,000" from whole naira. */
export function naira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

/** Is this question asked, given the answers so far? */
export function isAsked(field: BookingField, answers: Record<string, string>): boolean {
  return !field.showIf || Object.entries(field.showIf).every(([k, v]) => answers[k] === v);
}

/** How each way of meeting reads on a booking. */
export const meetLabel: Record<ServiceMode, { customer: string; artisan: string }> = {
  home: { customer: "They come to you", artisan: "You go to them" },
  walk_in: { customer: "You go to them", artisan: "They come to you" },
  drop_off: { customer: "You drop it off", artisan: "They drop it off" },
  online: { customer: "Online", artisan: "Online" },
};

export const statusLabel: Record<BookingStatus, { text: string; tone: "wait" | "good" | "off" }> = {
  requested: { text: "Waiting for an answer", tone: "wait" },
  accepted: { text: "In discussion", tone: "good" },
  quoted: { text: "Waiting for payment", tone: "wait" },
  paid: { text: "Paid, money held", tone: "good" },
  disputed: { text: "Problem reported", tone: "wait" },
  completed: { text: "Completed", tone: "good" },
  refunded: { text: "Refunded", tone: "off" },
  declined: { text: "Declined", tone: "off" },
  cancelled: { text: "Cancelled", tone: "off" },
  expired: { text: "No answer, closed", tone: "off" },
};

/** "Sat 21 Nov, 2:30pm" or "Sat 21 Nov 2026", from the Lagos local time the API sends. */
export function whenLabel(wantedAt: string, type: "date" | "datetime"): string {
  const [date, time] = wantedAt.split("T");
  const [y, m, d] = date.split("-").map(Number);
  // Build it as UTC and format in UTC, so the viewer's own timezone can't shift the day.
  const at = new Date(Date.UTC(y, m - 1, d, time ? Number(time.split(":")[0]) : 0, time ? Number(time.split(":")[1]) : 0));
  const day = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(at);
  if (type === "date") return `${day} ${y}`;
  const clock = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })
    .format(at)
    .replace(" ", "")
    .toLowerCase();
  return `${day}, ${clock}`;
}
