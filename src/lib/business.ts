/** A business account (shop) as its owner sees it. */
export type MyShop = {
  id: number;
  slug: string;
  name: string;
  status: "pending" | "active" | "rejected" | "suspended";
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
};

export type BusinessPricing = { trialMonths: number; periodMonths: number; feeNaira: number };

export type MyBusiness = { shop: MyShop | null; pricing: BusinessPricing };

/** Google Maps directions for a pinned shop (no API key needed). */
export function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
