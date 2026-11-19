import type { ServiceMode } from "@/lib/trades";

type TradeBrief = { slug: string; name: string; group: string; groupName: string };

/** One artisan in a list (GET /api/artisans). */
export type ArtisanSummary = {
  slug: string;
  name: string;
  trade: TradeBrief | null;
  extraTrades: TradeBrief[];
  modes: ServiceMode[];
  travelKm: number | null;
  yearsExperience: number | null;
  /** Straight-line distance from the customer, when we know where they are. */
  distanceKm: number | null;
  /** They come to this customer (home service, and the customer is within their travel distance). */
  comesToYou: boolean | null;
  city: string | null;
  state: string | null;
  coverUrl: string | null;
  isCacVerified: boolean;
  owner: { name: string; avatarUrl: string | null; isVerified: boolean; ratingAvg: number; ratingCount: number };
};

export type ArtisanPage = {
  data: ArtisanSummary[];
  meta: {
    trade: { slug: string; name: string; groupName: string };
    /** How we placed the customer: their device, their town's centre, or not at all. */
    from: "device" | "town" | "none";
    state: string | null;
    city: string | null;
    total: number;
    page: number;
    lastPage: number;
  };
};

/** "800 m away", "2.4 km away", "35 km away". */
export function distanceLabel(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m away`;
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}
