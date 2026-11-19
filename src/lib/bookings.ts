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

export type BookingStatus = "requested" | "accepted" | "declined" | "cancelled" | "expired";

export type Booking = {
  id: string;
  reference: string;
  status: BookingStatus;
  trade: { slug: string; name: string };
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
  shop: { slug: string; name: string; coverUrl: string | null; place: string; address: string | null };
  customer: { id: string; name: string; avatarUrl: string | null; isVerified: boolean };
  can: { accept: boolean; decline: boolean; cancel: boolean };
};

/** Is this question asked, given the answers so far? */
export function isAsked(field: BookingField, answers: Record<string, string>): boolean {
  return !field.showIf || Object.entries(field.showIf).every(([k, v]) => answers[k] === v);
}

/** How each way of meeting reads on a booking. */
export const meetLabel: Record<ServiceMode, { customer: string; artisan: string }> = {
  home: { customer: "They come to you", artisan: "You go to them" },
  walk_in: { customer: "You go to them", artisan: "They come to you" },
  drop_off: { customer: "You drop it off", artisan: "They drop it off" },
};

export const statusLabel: Record<BookingStatus, { text: string; tone: "wait" | "good" | "off" }> = {
  requested: { text: "Waiting for an answer", tone: "wait" },
  accepted: { text: "Accepted", tone: "good" },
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
