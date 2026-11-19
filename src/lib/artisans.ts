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
  /** Works online with clients anywhere in Nigeria. */
  worksOnline?: boolean;
  city: string | null;
  state: string | null;
  coverUrl: string | null;
  /** First photo of their first three portfolio projects. */
  workPhotos?: string[];
  projectsCount?: number;
  isCacVerified: boolean;
  /** Paid jobs customers were happy with (one star each). */
  stars: number;
  owner: { name: string; avatarUrl: string | null; isVerified: boolean; ratingAvg: number; ratingCount: number };
};

export type ArtisanPage = {
  data: ArtisanSummary[];
  meta: {
    trade: { slug: string; name: string; groupName: string; side?: "artisan" | "professional" };
    /** Only people who work online were asked for. */
    online?: boolean;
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

/* -------------------------------- rankings -------------------------------- */

export type RankingLevel = "town" | "state" | "nigeria";

/** GET /api/rankings */
export type RankingPage = {
  data: {
    rank: number;
    stars: number;
    artisan: {
      slug: string;
      name: string;
      coverUrl: string | null;
      city: string | null;
      state: string | null;
      isCacVerified: boolean;
      totalStars: number;
      owner: { name: string | null; avatarUrl: string | null; isVerified: boolean };
    };
  }[];
  meta: {
    trade: { slug: string; name: string };
    level: RankingLevel;
    place: string;
    state: string | null;
    /** "2026-11" or "2026" */
    period: string;
    periodKind: "month" | "year";
    periodLabel: string;
    isCurrent: boolean;
    total: number;
  };
};

/** GET /api/rankings/leaders: the top 3 of every trade with stars, for one place and period. */
export type LeadersPage = {
  data: {
    trade: { slug: string; name: string; group: string; groupName: string };
    top: RankingPage["data"];
  }[];
  meta: Omit<RankingPage["meta"], "trade" | "total">;
};

/** On a business page: its stars and where it stands this month in its main trade. */
export type ShopRanking = {
  stars: number;
  monthStars: number;
  period: string;
  periodLabel: string;
  places: { level: RankingLevel; place: string; rank: number; of: number }[];
};

/** "1st", "2nd", "3rd", "11th", "22nd". */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}
