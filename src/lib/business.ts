import type { ServiceMode } from "@/lib/trades";

/** A shop sells items; an artisan offers a service (barber, tailor, plumber…). */
export type BusinessKind = "shop" | "artisan" | "professional";

type TradeBrief = { slug: string; name: string; group: string; groupName: string };

/** What an artisan offers (null for shops). */
export type ArtisanDetails = {
  trade: TradeBrief | null;
  extraTrades: TradeBrief[];
  modes: ServiceMode[];
  travelKm: number | null;
  yearsExperience: number | null;
  /** Review of the services: pending, active (showing among artisans) or rejected. */
  status?: ServicesStatus;
};

/** One checked change, old and new side by side. */
export type ChangeItem = {
  field: "name" | "location" | "trades" | "storefront" | "cac";
  label: string;
  from: string;
  to: string;
  fromPhoto?: string | null;
  toPhoto?: string | null;
  toPin?: { lat: number; lng: number } | null;
  hasDocument?: boolean;
};

/** Services have their own review, so an approved shop can add them later. */
export type ServicesStatus = "pending" | "active" | "rejected" | null;

/** A business account (shop or artisan) as its owner sees it. */
export type MyShop = {
  id: number;
  slug: string;
  name: string;
  status: "pending" | "active" | "rejected" | "suspended";
  kind: BusinessKind;
  artisan: ArtisanDetails | null;
  servicesStatus: ServicesStatus;
  servicesReason: string | null;
  /** Edits waiting for our team (name, address, trades, storefront photo, CAC). */
  pendingChanges: { submittedAt: string | null; items: ChangeItem[] } | null;
  /** The last edits our team turned down (in the past month). */
  changesRejected: { reason: string | null; items: string[]; at: string | null } | null;
  rejectionReason: string | null;
  description: string;
  categories: string[];
  state: string | null;
  stateName: string | null;
  city: string | null;
  address: string;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  openingHours: string | null;
  cacNumber: string | null;
  hasCacDocument: boolean;
  cacVerified: boolean;
  photos: { id: number; url: string; isCover: boolean; isStorefront: boolean }[];
  submittedAt: string | null;
  approvedAt: string | null;
  subscriptionEndsAt: string | null;
  subscription: BusinessSubscription | null;
};

/** Where an approved business is with its paid time. */
export type BusinessSubscription = {
  /** active: more than 14 days left; ending: 14 or fewer; grace: ended, ads still up; lapsed: ads hidden */
  state: "active" | "ending" | "grace" | "lapsed";
  endsAt: string;
  graceEndsAt: string;
  daysLeft: number;
  adsHidden: boolean;
  isFreePeriod: boolean;
  renewal: {
    feeNaira: number;
    periodMonths: number;
    reference: string;
    bank: { name: string; accountNumber: string; accountName: string } | null;
  };
  pendingRequest: { requestedAt: string; payerName: string | null; amountNaira: number; note: string | null } | null;
  lastDeclined: { at: string | null; reason: string | null } | null;
  history: { paidAt: string | null; amountNaira: number; months: number; periodEndsAt: string | null }[];
};

export type BusinessPricing = { trialMonths: number; periodMonths: number; feeNaira: number };

export type MyBusiness = { shop: MyShop | null; pricing: BusinessPricing };

/** Google Maps directions for a pinned shop (no API key needed). */
/** Rough box around Nigeria, so a pasted pin in the wrong country is caught early. */
export function inNigeria(lat: number, lng: number): boolean {
  return lat >= 4 && lat <= 14 && lng >= 2.6 && lng <= 14.7;
}

/**
 * Reads a location people paste from Google Maps:
 * "7.255235, 5.216691", 7°15'18.9"N 5°13'00.1"E, or a link with @lat,lng / q=lat,lng / !3dlat!4dlng.
 * Short links (maps.app.goo.gl) can't be read without opening them, so they return null.
 */
export function parseLocation(input: string): { lat: number; lng: number } | null {
  const text = decodeURIComponent(input.trim());
  if (!text) return null;

  const dms = text.match(/(\d+(?:\.\d+)?)°\s*(\d+(?:\.\d+)?)['′]\s*(\d+(?:\.\d+)?)?["″]?\s*([NS])[\s,]+(\d+(?:\.\d+)?)°\s*(\d+(?:\.\d+)?)['′]\s*(\d+(?:\.\d+)?)?["″]?\s*([EW])/i);
  if (dms) {
    const part = (d: string, m: string, s?: string) => Number(d) + Number(m) / 60 + Number(s ?? 0) / 3600;
    const lat = part(dms[1], dms[2], dms[3]) * (dms[4].toUpperCase() === "S" ? -1 : 1);
    const lng = part(dms[5], dms[6], dms[7]) * (dms[8].toUpperCase() === "W" ? -1 : 1);
    return { lat: Number(lat.toFixed(7)), lng: Number(lng.toFixed(7)) };
  }

  const patterns = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return { lat: Number(Number(m[1]).toFixed(7)), lng: Number(Number(m[2]).toFixed(7)) };
  }
  return null;
}

export function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
