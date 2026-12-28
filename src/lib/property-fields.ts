// Plain values, safe to use on the server (the ad page) as well as in the browser.
export const FEE_FIELDS = ["agency_fee", "agreement_fee", "caution_fee", "service_charge"] as const;
export const FEE_LABELS: Record<(typeof FEE_FIELDS)[number], string> = {
  agency_fee: "Agency fee",
  agreement_fee: "Agreement fee",
  caution_fee: "Caution deposit",
  service_charge: "Service charge",
};
export const isFeeField = (key: string) => (FEE_FIELDS as readonly string[]).includes(key);

export const unitWords = (unit?: string | null) => (unit ? ` per ${unit}` : "");
export const priceLabel = (category: string) =>
  category === "short-let" ? "Price per night" : category === "land" || category === "house-sale" ? "Price" : "Rent per year";

