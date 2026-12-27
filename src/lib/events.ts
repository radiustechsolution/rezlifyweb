import type { Flyer } from "./flyer";
import { call, json } from "./site-builder";

export type Design = "poster" | "editorial" | "photo" | "night" | "ticket";
export type TicketStyle = "aurora" | "sky" | "wrapped" | "festival";
export type TicketTone = "sunset" | "emerald" | "ocean" | "fire" | "night";
export type Theme = { accent?: string; dark?: boolean; rounded?: boolean; header?: boolean; ticket?: TicketStyle; tone?: TicketTone };
export type QuestionType = "text" | "long" | "email" | "phone" | "number" | "date" | "choice" | "checkboxes" | "dropdown" | "rating" | "scale" | "time" | "agree";
export type Question = { id: string; label: string; type: QuestionType; required: boolean; options: string[]; showIf?: { id: string; is: string } | null };
export type SeatPlan = { section?: string; rows?: number; perRow?: number; tables?: number; perTable?: number; first?: number; whole?: boolean };
export type Ticket = { id?: number; name: string; priceNaira: number; capacity?: number | null; soldOut?: boolean; registrationsCount?: number; seating?: "seats" | "tables" | null; seatPlan?: SeatPlan | null; tableSize?: number | null };

export type EventView = {
  slug: string;
  kind: "event" | "form" | "flyer";
  title: string;
  subtitle?: string | null;
  shortCode?: string | null;
  contactPhone?: string | null;
  senderName?: string | null;
  replyTo?: string | null;
  maxPerBooking?: number;
  groupFields?: GroupFields;
  description: string | null;
  venue: string | null;
  city: string | null;
  startsAt: string | null;
  endsAt: string | null;
  design: Design;
  theme: Theme | null;
  bannerUrl: string | null;
  logoUrl: string | null;
  questions: Question[];
  tickets: Ticket[];
  registered: number;
  seatsLeft: number | null;
  closedReason: string | null;
  isOnline?: boolean;
  thanksMessage?: string | null;
  redirectUrl?: string | null;
  redirectLabel?: string | null;
  /** The organiser's own copy. Guests get it on their ticket. */
  joinUrl?: string | null;
  /** Set when the organiser lets guests make a flyer. */
  flyer?: Flyer | null;
  /** "after": offered once they register. "both": on the event page too. */
  flyerWhen?: "after" | "both";
  /** Whether a confirmation is emailed. */
  sendEmail?: boolean;
  onePerPerson?: boolean;
  /** Set when buyers may ask for their money back, up to this many days before the event or after paying. */
  refunds?: { days: number } | null;
  /** Only the changing code on the ticket page gets in. */
  liveTickets?: boolean;
};

export type OwnerEvent = EventView & { doorToken?: string | null; id: string; status: "draft" | "open" | "closed"; capacity: number | null; closesAt: string | null; suspended: boolean; flyerOn: boolean; flyersMade: number; flyerMarkPrice?: number; money: Money };
/** Ticket money. earned is in kobo. */
export type Money = { feePercent: number; feePayer: "owner" | "rezlify"; releaseWhen: "after_event" | "after_sale"; releaseHours: number; sold: number; earned: number; hasBankAccount: boolean; refundsWaiting?: number; refundable?: number };
export const naira = (amount: number) => `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
export type After = { message: string | null; url: string | null; label: string | null };
export type MyTicket = { live?: { id: number; secret: string; every: number; now: number } | null; cancelled?: boolean; refund?: { state: "open" | "asked" | "declined" | "refunded"; until: string | null; amountNaira: number } | null; others?: { name: string; code: string; seat?: string | null }[]; seat?: string | null; tableGuest?: boolean; group?: boolean; paidNaira?: number; after?: After; joinUrl?: string | null; code: string; name: string | null; ticket: string | null; checkedIn: boolean };
export type Person = { seat?: string | null; refunded?: boolean; payment?: { id: number; paidNaira: number; refundNaira: number; refundable: boolean; state: "paid" | "waiting" | "declined" | "refunded" } | null; id: number; name: string | null; email: string | null; phone: string | null; ticket: string | null; answers: Record<string, string | string[]>; code: string; checkedInAt: string | null; createdAt: string };
export type People = { data: Person[]; total: number; page: number; lastPage: number; checkedIn: number };

export const DESIGNS: [Design, string, string][] = [
  ["photo", "Photo", "Your picture first"],
  ["poster", "Poster", "Giant date and tiles"],
  ["editorial", "Editorial", "Clean and elegant"],
  ["night", "Night", "Dark, huge lettering"],
  ["ticket", "Ticket", "Like an admission pass"],
];

export const ACCENTS = ["#0a7a55", "#1d3fbf", "#6b1f5c", "#b3261e", "#0b0f0e"];

/** Where guests open a page. */
export const eventLink = (slug: string) => (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? `https://www.rezlify.com/e/${slug}` : `/e/${slug}`);

/** Black or white, whichever can be read on this colour. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#0b0f0e" : "#ffffff";
}

const lagos = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", ...options }).format(new Date(iso));
export const dayNumber = (iso: string) => lagos(iso, { day: "numeric" });
export const monthShort = (iso: string) => lagos(iso, { month: "short" }).toUpperCase();
export const yearOf = (iso: string) => lagos(iso, { year: "numeric" });
export const longDate = (iso: string) => lagos(iso, { weekday: "long", day: "numeric", month: "long" });
export const timeOf = (iso: string) => lagos(iso, { hour: "numeric", minute: "2-digit", hour12: true });

/* The organiser's calls. */
const base = "/api/me/events";
export const fetchEvents = () => call<{ data: OwnerEvent[] }>(base).then((r) => r.data);
export const fetchEvent = (id: string) => call<{ data: OwnerEvent }>(`${base}/${id}`).then((r) => r.data);
export const createEvent = (body: unknown) => call<{ data: OwnerEvent }>(base, json("POST", body)).then((r) => r.data);
export const saveEvent = (id: string, body: unknown) => call<{ data: OwnerEvent }>(`${base}/${id}`, json("PATCH", body)).then((r) => r.data);
export const checkShortLink = (code: string, event: string) => call<{ available: boolean; message: string }>(`/api/me/short-link?code=${encodeURIComponent(code)}&event=${event}`);
export const removeEvent = (id: string) => call(`${base}/${id}`, json("DELETE"));
export const hostAgain = (id: string) => call<{ data: OwnerEvent }>(`${base}/${id}/duplicate`, json("POST")).then((r) => r.data);
export const fetchPeople = (id: string, page: number, search: string) => call<People>(`${base}/${id}/registrations?page=${page}&search=${encodeURIComponent(search)}`);
export const checkIn = (id: string, code: string) => call<{ firstTime: boolean; data: Person }>(`${base}/${id}/checkin`, json("POST", { code }));

export type RefundRequest = { id: number; name: string; email: string; phone: string | null; ticket: string | null; quantity: number; paidNaira: number; refundNaira: number; reason: string | null; askedAt: string; state: "waiting" | "declined" | "refunded" };
export const fetchRefunds = (id: string) => call<{ data: RefundRequest[]; held: number }>(`${base}/${id}/refunds`);
export const answerRefund = (id: string, order: number, yes: boolean) => call<{ message: string }>(`${base}/${id}/refunds/${order}/${yes ? "approve" : "decline"}`, json("POST"));
export const refundAll = (id: string) => call<{ message: string }>(`${base}/${id}/refunds/all`, json("POST", { confirm: true }));

/** Naira. taken − refunded = commission + paystack + yours, and yours = sent + on the way + waiting. */
export type MoneyReport = {
  totals: { taken: number; refunded: number; sentBack: number; commission: number; paystack: number; yours: number; sent: number; onTheWay: number; waiting: number; tickets: number; payments: number; refundedTickets: number };
  waiting: { why: string; amount: number }[];
  ticketTypes: { name: string; tickets: number; taken: number; yours: number }[];
  days: { date: string; tickets: number; taken: number }[];
  transfers: { amount: number; state: "sent" | "sending"; at: string; bank: string | null; reference: string | null }[];
};
export const fetchMoneyReport = (id: string) => call<{ data: MoneyReport }>(`${base}/${id}/money`).then((r) => r.data);
export const moneyFile = (id: string, list: "summary" | "payments") => `${base}/${id}/money.csv?list=${list}`;

export const makeDoorLink = (id: string) => call<{ data: { token: string } }>(`${base}/${id}/door`, json("POST")).then((r) => r.data.token);
export const stopDoorLink = (id: string) => call(`${base}/${id}/door`, json("DELETE"));

export async function uploadImage(id: string, kind: "banner" | "logo", photo: File): Promise<void> {
  const form = new FormData();
  form.append("kind", kind);
  form.append("photo", photo);
  const res = await fetch(`${base}/${id}/images`, { method: "POST", body: form, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? "That picture did not upload.");
}

export const removeImage = (id: string, kind: "banner" | "logo") => call(`${base}/${id}/images/${kind}`, json("DELETE"));
export const removeFlyerArt = (id: string) => call(`${base}/${id}/flyer`, json("DELETE"));
type MarkStart = { clean: true } | { clean: false; reference: string; url: string; accessCode: string; price: number };
export const buyFlyerMark = async (id: string) => (await call<{ data: MarkStart }>(`${base}/${id}/remove-mark`, json("POST"))).data;
export const checkFlyerMark = async (id: string) => (await call<{ data: { clean: boolean } }>(`${base}/${id}/remove-mark/check`, json("POST"))).data.clean;
export async function uploadFlyerArt(id: string, photo: File): Promise<void> {
  if (photo.size > 4 * 1024 * 1024) throw new Error("That file is over 4 MB. Export it as a JPG and try again.");
  const form = new FormData();
  form.append("photo", photo);
  const res = await fetch(`${base}/${id}/flyer`, { method: "POST", body: form, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? "That picture did not upload.");
}

/** Someone who made a flyer without registering. */
export type FlyerGuest = { name: string; phone: string | null; email: string | null; times: number; createdAt: string };
export const fetchFlyerGuests = (id: string) => call<{ total: number; data: FlyerGuest[] }>(`/api/me/events/${id}/flyer-guests`);

type Ask = "off" | "optional" | "required";
/** What is asked about each extra person in a booking. Their name is always asked. */
export type GroupFields = { email: Ask; phone: Ask; questions: boolean };
export type OtherPerson = { name: string; email: string; phone: string; answers: Record<string, string | string[]> };

/** The link to give people: the short one when the organiser has chosen an ending. */
export const shareLink = (e: { slug: string; shortCode?: string | null }) => (e.shortCode ? eventLink(e.slug).replace(`/e/${e.slug}`, `/s/${e.shortCode}`) : eventLink(e.slug));
