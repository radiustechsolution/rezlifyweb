"use client";

import { camelKeys } from "./camel";
import { siteHeaders } from "./site-current";
import { call, json, SiteError } from "./site-builder";

/** The owner's products, as the API sends them. Money here is kobo, except the *Naira fields the forms use. */
export type SiteProductPhoto = { path: string; url: string };

export type SiteProduct = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  /** What the owner groups it under, like Shoes. Shops show these as filter chips. */
  category: string | null;
  price: number;
  priceNaira: number;
  compareAtPrice: number | null;
  unit: string;
  minQuantity: number;
  quantityStep: number;
  photos: SiteProductPhoto[];
  inStock: boolean;
  trackStock: boolean;
  stock: number | null;
  isVisible: boolean;
  /** Shown under a shop's "Featured" tab. */
  featured: boolean;
  /** Days of notice a made-to-order item needs. 0 for none. */
  leadDays?: number;
  /** What the customer's note is called on this item, like "Message on the cake". */
  noteLabel?: string | null;
  position: number;
  /** How many websites it is on. */
  websites?: number;
  options: { id: number; name: string; kind: string; values: { id: number; label: string; swatch?: string | null }[] }[];
  /** One per size (or size and colour…). Stock is only sent to the owner. */
  variants?: { id: number; valueIds: number[]; label: string; price: number; inStock: boolean; stock?: number }[];
  /** What customers pick on this item (Protein, Size, Extras…). Price changes are kobo and can be negative. */
  choiceGroups?: { id: number; name: string; required: boolean; multiple: boolean; min: number; max: number | null; choices: { id: number; name: string; priceDelta: number; available: boolean; default: boolean }[] }[];
};

export type SiteUnit = { key: string; label: string; minQuantity: number; quantityStep: number };
export type ProductStatus = "visible" | "hidden" | "sold_out";
export type ProductSort = "arranged" | "newest" | "name" | "price_low" | "price_high";
export type ProductQuery = { page?: number; perPage?: number; q?: string; category?: string; status?: ProductStatus | ""; sort?: ProductSort; ids?: number[]; withChoices?: boolean };

/** One page of products, plus numbers for the whole shop (for the tabs and the category list). */
export type ProductList = {
  data: SiteProduct[];
  meta: { total: number; page: number; lastPage: number; perPage: number };
  counts: { all: number; visible: number; hidden: number; soldOut: number; noCategory: number };
  categories: { name: string; count: number }[];
  units: SiteUnit[];
  max: number;
};

export type BulkAction = "show" | "hide" | "delete" | "remove" | "feature" | "unfeature" | "top" | "category";

export type ProductInput = Partial<{
  name: string;
  description: string | null;
  category: string | null;
  price_naira: number;
  compare_at_price_naira: number | null;
  unit: string;
  track_stock: boolean;
  stock: number | null;
  is_visible: boolean;
  is_featured: boolean;
  lead_days: number;
  note_label: string | null;
}>;

export const MAX_PRODUCT_PHOTOS = 8;

/** Where one website's products are changed, and where the whole account's list is (Studio's Products page). */
export const SITE_PRODUCTS = "/api/me/site/products";
export const ALL_PRODUCTS = "/api/me/products";

export function fetchProducts(query: ProductQuery = {}): Promise<ProductList> {
  const p = new URLSearchParams();
  if (query.page && query.page > 1) p.set("page", String(query.page));
  if (query.perPage) p.set("per_page", String(query.perPage));
  if (query.q?.trim()) p.set("q", query.q.trim());
  if (query.category) p.set("category", query.category);
  if (query.status) p.set("status", query.status);
  if (query.sort && query.sort !== "arranged") p.set("sort", query.sort);
  if (query.ids?.length) p.set("ids", query.ids.join(","));
  if (query.withChoices) p.set("with_choices", "1");
  const qs = p.toString();
  return call<ProductList>(`/api/me/site/products${qs ? `?${qs}` : ""}`);
}
export const bulkProducts = (ids: number[], action: BulkAction, category?: string) =>
  call<{ changed: number; message: string }>("/api/me/site/products/bulk", json("POST", { ids, action, ...(action === "category" ? { category: category ?? "" } : {}) }));
export const addProduct = (input: ProductInput, base = SITE_PRODUCTS) => call<{ data: SiteProduct }>(base, json("POST", input)).then((r) => r.data);
export const saveProduct = (id: number, input: ProductInput, base = SITE_PRODUCTS) => call<{ data: SiteProduct }>(`${base}/${id}`, json("PATCH", input)).then((r) => r.data);
export const deleteProduct = (id: number, base = SITE_PRODUCTS) => call<unknown>(`${base}/${id}`, json("DELETE"));
export const orderProducts = (ids: number[]) => call<unknown>("/api/me/site/products/order", json("POST", { ids }));
export const keepProductPhotos = (id: number, keep: string[], base = SITE_PRODUCTS) => call<{ data: SiteProduct }>(`${base}/${id}/photos`, json("PATCH", { keep })).then((r) => r.data);

/** Sends pictures for one product (the API takes several at once). */
export async function addProductPhotos(id: number, files: File[], base = SITE_PRODUCTS): Promise<SiteProduct> {
  const form = new FormData();
  files.forEach((f) => form.append("photos[]", f));
  let res: Response;
  try {
    res = await fetch(`${base}/${id}/photos`, { method: "POST", body: form, headers: { Accept: "application/json", ...siteHeaders() }, cache: "no-store" });
  } catch {
    throw new SiteError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new SiteError(Object.values(errors)[0]?.[0] ?? body?.message ?? "The photos could not be saved.", res.status, errors);
  }
  return camelKeys<{ data: SiteProduct }>(body).data;
}

/** One question as the editor sends it: price changes in whole naira, ids kept so open baskets stay valid. */
export type ChoiceGroupInput = {
  id?: number;
  name: string;
  required: boolean;
  multiple: boolean;
  max_picks: number | null;
  choices: { id?: number; name: string; price_delta_naira: number; is_available: boolean; is_default: boolean }[];
};

export const saveProductChoices = (id: number, groups: ChoiceGroupInput[], base = SITE_PRODUCTS) =>
  call<{ data: SiteProduct }>(`${base}/${id}/choices`, json("PUT", { groups })).then((r) => r.data);

export const saveProductSizes = (id: number, sizes: { label: string; stock: number }[], base = SITE_PRODUCTS) =>
  call<{ data: SiteProduct }>(`${base}/${id}/sizes`, json("PUT", { sizes })).then((r) => r.data);

/** One line of Studio's Products page: a product, or a marketplace ad. Money is kobo. */
export type LibraryRow = {
  kind: "product" | "ad";
  id: number | string;
  name: string;
  price: number;
  photo: string | null;
  stock: number | null;
  soldOut: boolean;
  websites: string[];
  /** The ad's state in the marketplace; null for a product that is not there. */
  market: string | null;
  product?: SiteProduct;
};
export type Library = { data: LibraryRow[]; meta: { total: number; page: number; lastPage: number }; counts: { all: number }; categories: string[]; units: SiteUnit[] };
export type LibraryShow = "" | "website" | "market" | "sold_out";

export function fetchLibrary({ page, q, show }: { page: number; q: string; show: LibraryShow }): Promise<Library> {
  const p = new URLSearchParams();
  if (page > 1) p.set("page", String(page));
  if (q) p.set("q", q);
  if (show) p.set("show", show);
  const qs = p.toString();
  return call<Library>(`${ALL_PRODUCTS}${qs ? `?${qs}` : ""}`);
}

/** One of the owner's products, to pick from for this website. Price is kobo. */
export type PickRow = { id: number; name: string; price: number; photo: string | null; stock: number | null; soldOut: boolean; here: boolean; websites: string[] };

export function fetchMine({ page, q }: { page: number; q: string }): Promise<{ data: PickRow[]; meta: { total: number; page: number; lastPage: number } }> {
  const p = new URLSearchParams();
  if (page > 1) p.set("page", String(page));
  if (q) p.set("q", q);
  const qs = p.toString();
  return call(`${SITE_PRODUCTS}/mine${qs ? `?${qs}` : ""}`);
}
export const addFromMine = (ids: number[]) => call<{ added: number; message: string }>(`${SITE_PRODUCTS}/add`, json("POST", { ids }));
export const removeFromSite = (id: number) => call<unknown>(`${SITE_PRODUCTS}/${id}/remove`, json("POST", {}));

/** A product's marketplace ad, if it has one, and what still stops it being listed. */
export type MarketListing = {
  id: string;
  status: string;
  reason: string | null;
  category: string;
  rootCategory: string | null;
  condition: string;
  state: string | null;
  city: string | null;
  delivery: string[];
  contactPhone?: string | null;
  fits?: { make: string; model: string | null; from: number | null; to: number | null }[];
  specs: Record<string, string>;
};
export type MarketState = { problems: string[]; listing: MarketListing | null };
export type MarketInput = { category: string; condition: string; state: string; city: string; delivery: string[]; specs: Record<string, string>; contact_phone?: string; fits?: { make: string; model: string; from: string; to: string }[] };

/**
 * Detail keys such as "shoe_size" are the server's own names, so the answer is read without renaming anything inside specs.
 */
export async function marketCall(id: number, method: "GET" | "PUT" | "DELETE" = "GET", input?: MarketInput): Promise<MarketState> {
  let res: Response;
  try {
    res = await fetch(`${ALL_PRODUCTS}/${id}/market`, {
      method,
      headers: { Accept: "application/json", ...(input ? { "Content-Type": "application/json" } : {}), ...siteHeaders() },
      body: input ? JSON.stringify(input) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new SiteError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errors: Record<string, string[]> = body?.errors ?? {};
    throw new SiteError(Object.values(errors)[0]?.[0] ?? body?.message ?? "That did not work. Please try again.", res.status, errors);
  }
  const data = body.data as { problems: string[]; listing: (Omit<MarketListing, "rootCategory"> & { root_category: string | null }) | null };
  return { problems: data.problems, listing: data.listing ? { ...data.listing, rootCategory: data.listing.root_category } : null };
}
