import { rootCategories } from "@/lib/mock/categories";
import { conditions } from "@/lib/mock/filters";
import { states } from "@/lib/mock/locations";

/** Every filter the search page understands. All values are strings straight from the URL. */
export type SearchFilters = {
  q?: string;
  category?: string;
  brand?: string;
  min_price?: string; // naira
  max_price?: string; // naira
  max_total?: string; // property: everything to move in, naira
  condition?: string;
  state?: string;
  verified?: string; // "1"
  buy_now?: string; // "1"
  sort?: string; // newest | hot | popular | price_asc | price_desc
};

export const FILTER_KEYS: (keyof SearchFilters)[] = [
  "q",
  "category",
  "brand",
  "min_price",
  "max_price",
  "max_total",
  "condition",
  "state",
  "verified",
  "buy_now",
  "sort",
];

export const sortOptions = [
  { id: "newest", label: "Newest first" },
  { id: "hot", label: "In demand" },
  { id: "popular", label: "Most viewed" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
];

/** Turn Next.js searchParams into clean filters (first value only, trimmed, empties dropped). */
export function parseFilters(raw: Record<string, string | string[] | undefined>): SearchFilters {
  const out: SearchFilters = {};
  for (const key of FILTER_KEYS) {
    const v = raw[key];
    const value = (Array.isArray(v) ? v[0] : v)?.trim();
    if (value) out[key] = value;
  }
  return out;
}

/**
 * A category's own details used as filters, e.g. { type: "Shoes", shoe_size: "EU 43" }.
 * In the address bar they're f_type=Shoes&f_shoe_size=EU+43. Numbers are "min-max".
 * (Brand keeps its own `brand` filter.)
 */
export type SpecFilters = Record<string, string>;

const SPEC_PREFIX = "f_";

export function parseSpecFilters(raw: Record<string, string | string[] | undefined> | URLSearchParams): SpecFilters {
  const out: SpecFilters = {};
  const entries: [string, string | string[] | undefined][] = raw instanceof URLSearchParams ? [...raw.entries()] : Object.entries(raw);
  for (const [name, v] of entries) {
    if (!name.startsWith(SPEC_PREFIX)) continue;
    const key = name.slice(SPEC_PREFIX.length);
    const value = (Array.isArray(v) ? v[0] : v)?.trim();
    if (/^[a-z0-9_]{1,40}$/.test(key) && value) out[key] = value.slice(0, 60);
  }
  return out;
}

export function toQueryString(filters: SearchFilters, specs: SpecFilters = {}): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const v = filters[key];
    if (v) params.set(key, v);
  }
  for (const [key, v] of Object.entries(specs)) {
    if (v) params.set(`${SPEC_PREFIX}${key}`, v);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** "40-" -> "From 40", "-40" -> "Up to 40", "40-60" -> "40 to 60" */
export function rangeLabel(value: string): string {
  const [min, max] = value.split("-");
  if (min && max) return `${min} to ${max}`;
  if (min) return `From ${min}`;
  return `Up to ${max ?? ""}`;
}

/** Find a category (root or sub) by slug. */
export function findCategory(slug?: string) {
  if (!slug) return null;
  for (const root of rootCategories) {
    if (root.slug === slug) return { name: root.name, slug: root.slug, children: root.children.map((c) => c.slug) };
    const sub = root.children.find((c) => c.slug === slug);
    if (sub) return { name: sub.name, slug: sub.slug, children: [sub.slug] };
  }
  return null;
}

const naira = new Intl.NumberFormat("en-NG");

/** Human labels for the active-filter chips. */
export function filterLabel(key: keyof SearchFilters, value: string): string {
  switch (key) {
    case "q":
      return `“${value}”`;
    case "category":
      return findCategory(value)?.name ?? value;
    case "min_price":
      return `From ₦${naira.format(Number(value))}`;
    case "max_price":
      return `Up to ₦${naira.format(Number(value))}`;
    case "max_total":
      return `Move in with ₦${naira.format(Number(value))}`;
    case "condition":
      return conditions.find((c) => c.value === value)?.label ?? value;
    case "state":
      return states.find((s) => s.slug === value)?.name ?? value;
    case "verified":
      return "Verified sellers";
    case "buy_now":
      return "Buy now available";
    default:
      return value;
  }
}
