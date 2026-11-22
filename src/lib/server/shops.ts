import type { ArtisanDetails, BusinessKind } from "@/lib/business";
import type { ShopRanking } from "@/lib/artisans";
import type { Review, ReviewSummary } from "@/lib/reviews";
import { cookies } from "next/headers";
import { cache } from "react";
import type { ListingSummary } from "@/lib/types";
import { TOKEN_COOKIE, laravel } from "./laravel";

export type ShopPhoto = {
  url: string;
  width: number | null;
  height: number | null;
  isCover: boolean;
  isStorefront: boolean;
};

export type ShopProfile = {
  /** A checked lawyer, while their directory listing is paid for. */
  lawyer?: import("@/lib/lawyers").LawyerPublic | null;
  /** Ready-made offers at a fixed price (online work). */
  packages?: import("@/lib/packages").ServicePackage[];
  /** Best work, in the owner's order (up to 10 projects). */
  portfolio?: import("@/lib/portfolio").PortfolioProject[];
  slug: string;
  name: string;
  kind: BusinessKind;
  /** What an artisan offers; null for shops. */
  artisan: ArtisanDetails | null;
  /** Stars and this month's standing; null for shops that don't offer services. */
  ranking?: ShopRanking | null;
  /** Months and years it finished No. 1, biggest first: "Top barber in Akure · October 2026". */
  /** What customers said about the work (completed bookings): summary and the latest few. */
  serviceReviews?: { summary: ReviewSummary; latest: Review[] } | null;
  awards?: { title: string; level: "town" | "state" | "nigeria"; periodKind: "month" | "year"; period: string }[];
  /** The owner's verified selfie, once our team approves it. Shown as the page's profile picture. */
  profilePhotoUrl?: string | null;
  description: string | null;
  categories: { slug: string; name: string }[];
  photos: ShopPhoto[];
  address: string | null;
  landmark: string | null;
  city: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  openingHours: string | null;
  isCacVerified: boolean;
  businessSince: string | null;
  activeListings: number;
  owner: {
    id: string;
    name: string;
    avatarUrl: string | null;
    isVerified: boolean;
    ratingAvg: number;
    ratingCount: number;
  };
};

export type OwnerNotice = {
  adsHidden: boolean;
  state: "active" | "ending" | "grace" | "lapsed" | null;
  endsAt: string | null;
  /** Their services' review: null (none yet), pending, active or rejected. */
  services?: "pending" | "active" | "rejected" | null;
};

export type ShopPage = {
  shop: ShopProfile;
  /** The signed-in person owns this business. */
  isOwner: boolean;
  ownerNotice: OwnerNotice | null;
  listings: ListingSummary[];
  page: number;
  lastPage: number;
  total: number;
};

/** A business's public page. "missing" if there's no approved business with that name, null if the API is down. */
export const getShopPage = cache(async (slug: string, page = 1, sort = "newest"): Promise<ShopPage | "missing" | null> => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return "missing";
  const token = (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (sort !== "newest") params.set("sort", sort);

  try {
    const res = await laravel(`/shops/${slug}?${params}`, { token });
    if (res.status === 404) return "missing";
    if (!res.ok) return null;
    const body = (await res.json()) as {
      data: ListingSummary[];
      shop: ShopProfile;
      isOwner?: boolean;
      ownerNotice?: OwnerNotice | null;
      meta: { current_page: number; last_page: number; total: number };
    };
    return { shop: body.shop, isOwner: Boolean(body.isOwner), ownerNotice: body.ownerNotice ?? null, listings: body.data, page: body.meta.current_page, lastPage: body.meta.last_page, total: body.meta.total };
  } catch {
    return null;
  }
});

/** The shop's best photo for the top of the page: the cover, else the storefront, else the first. */
export function coverOf(shop: ShopProfile): ShopPhoto | null {
  return shop.photos.find((p) => p.isCover) ?? shop.photos.find((p) => p.isStorefront) ?? shop.photos[0] ?? null;
}

/** Google Maps directions to the shop: the pin if there is one, else the written address. */
export function directionsLink(shop: ShopProfile): string {
  if (shop.latitude !== null && shop.longitude !== null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`;
  }
  const where = [shop.address, shop.city, shop.state, "Nigeria"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;
}
