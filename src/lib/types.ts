/**
 * Shapes the frontend expects from the Laravel API.
 * Laravel's API resources (ListingSummaryResource, ListingDetailResource) return exactly these.
 */

export type ListingStatus = "draft" | "pending_review" | "active" | "sold" | "paused" | "rejected" | "removed";

export type ListingCondition = "brand_new" | "foreign_used" | "nigerian_used" | "refurbished" | "faulty";

export type Photo = {
  url: string;
  width: number | null;
  height: number | null;
  blurhash: string | null;
};

export type SellerSummary = {
  id: string;
  name: string;
  avatarUrl: string | null;
  isVerified: boolean;
  ratingAvg: number;
  ratingCount: number;
};

/** An approved business an ad belongs to. Null for personal sellers. */
export type ShopBadge = {
  name: string;
  slug: string;
  isCacVerified: boolean;
};

/** What a listing card needs. The full product page gets more. */
export type ListingSummary = {
  id: string;
  slug: string;
  title: string;
  price: number; // kobo
  isNegotiable: boolean;
  condition: ListingCondition;
  /** What this category calls the condition, e.g. "Thrift / okrika" for clothes. */
  conditionLabel?: string;
  brand: string | null; // from the seller's form, e.g. "Apple"
  highlights: string[]; // 2-3 key specs chosen by the API, e.g. ["256GB", "Battery 88%"]
  category: { name: string; slug: string };
  location: { city: string; state: string };
  photo: Photo | null;
  photoCount: number;
  isBoosted: boolean;
  canBuyNow: boolean;
  /** Property: how often the price is paid, and everything it takes to move in (kobo). */
  priceUnit?: "year" | "night" | null;
  totalCost?: number | null;
  /** Still has stock (it may be in stock but not payable online yet). */
  inStock?: boolean;
  isSaved: boolean;
  publishedAt: string; // ISO
  seller: SellerSummary;
  shop?: ShopBadge | null;
};

export type SpecRow = { label: string; value: string };

/** Everything the item page needs. */
export type ListingDetail = ListingSummary & {
  description: string;
  photos: Photo[];
  specs: SpecRow[];
  /** Property: fees on top of the price, in kobo. */
  fees?: Record<string, number>;
  viewsCount: number;
  deliveryOptions: ("meetup" | "seller_delivery")[];
  /** Sizes to pick from, with how many are left of each. Missing when it has none. */
  sizes?: { label: string; left: number }[] | null;
  /** Building materials: the most that can be ordered at once, and what one is (Bag, Trip…). */
  bulk?: { max: number; unit: string | null } | null;
  /** Vehicles and parts: no payment, chat or call. hasPhone: the seller shows a number. */
  chatOnly?: boolean;
  hasPhone?: boolean;
  fits?: { make: string; model: string | null; from: number | null; to: number | null }[];
  status: ListingStatus;
  /** Food: its best-before date (YYYY-MM-DD), and whether that has passed (then it's hidden and can't be bought). */
  bestBefore?: string | null;
  isPastBestBefore?: boolean;
  seller: SellerSummary & {
    memberSince: string; // ISO
    activeListings: number;
    city: string;
    state: string;
    shopSlug: string | null;
  };
};
