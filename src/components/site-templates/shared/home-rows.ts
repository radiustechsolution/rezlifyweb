import type { PublishedSite } from "@/lib/server/sites";
import { items, safeUrl } from "../anchor/helpers";

/** A home on a house agent's website. It is one row of a "Listings" section, with the fees paid on top of the price. */
export type HomeRow = { name?: string; price?: string; place?: string; status?: string; details?: string; body?: string; photo?: string; agency?: string; agreement?: string; caution?: string; service?: string };

export const FEES: { key: "agency" | "agreement" | "caution" | "service"; label: string }[] = [
  { key: "agency", label: "Agency fee" },
  { key: "agreement", label: "Agreement fee" },
  { key: "caution", label: "Caution deposit" },
  { key: "service", label: "Service charge" },
];

/** A hint left in square brackets, waiting for the owner's own words. */
export const isHint = (value: unknown) => typeof value === "string" && value.includes("[");

/** "₦250,000 a year" is 250000, "₦2.5m" is 2500000, "0" or "None" is 0. Null when no amount is written. */
export function amountOf(written: unknown): number | null {
  const s = String(written ?? "").trim().toLowerCase();
  if (!s || isHint(s)) return null;
  if (/^(none|nil|free|no( \w+)?( fee)?|-)$/.test(s)) return 0;
  const m = s.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|m|million|thousand)?(?![a-z])/);
  if (!m) return null;
  const unit = m[2] === "k" || m[2] === "thousand" ? 1_000 : m[2] ? 1_000_000 : 1;
  return Math.round(Number(m[1].replace(/,/g, "")) * unit);
}

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/**
 * What it costs to move in. A total is given only when the price and every fee have been written (0 where there is none),
 * so a visitor is never shown a total with something left out.
 */
export function totalOf(h: HomeRow): { total: number | null; words: string } {
  const parts = [h.price, ...FEES.map((f) => h[f.key])];
  if (parts.some(isHint)) return { total: null, words: "₦ [total]" };
  const amounts = parts.map(amountOf);
  if (amounts.some((a) => a === null)) return { total: null, words: "Ask us" };
  const total = (amounts as number[]).reduce((a, b) => a + b, 0);
  return { total, words: naira(total) };
}

export const isGone = (h: HomeRow) => /\b(sold|taken|rented|let out)\b/i.test(h.status ?? "");
export const kindOf = (h: HomeRow): "rent" | "buy" | "short" => (/short|night/i.test(`${h.status} ${h.price}`) ? "short" : /sale|sold|buy/i.test(h.status ?? "") ? "buy" : "rent");
export const totalLabel = (h: HomeRow) => (kindOf(h) === "rent" ? "To move in" : "Total with fees");

export const homesIn = (c: Record<string, unknown>): HomeRow[] => items<HomeRow>(c).filter((h) => h.name);

/** Every home written anywhere on the website, once each. */
export function homesOf(site: PublishedSite): HomeRow[] {
  const all = site.pages.flatMap((p) => p.sections).filter((s) => s.type === "listings").flatMap((s) => homesIn(s.content));
  return all.filter((h, i) => all.findIndex((x) => x.name === h.name && x.place === h.place) === i);
}

/** The areas the agent covers: those listed in an areas section, and those of the homes. */
export function areasOf(site: PublishedSite): string[] {
  const listed = site.pages.flatMap((p) => p.sections).filter((s) => s.type === "services" && s.variant === "areas").flatMap((s) => items<{ name?: string }>(s.content).map((r) => r.name));
  return [...new Set([...listed, ...homesOf(site).map((h) => h.place)].map((a) => String(a ?? "").trim()).filter((a) => a && !isHint(a)))];
}

export const photoOf = (h: HomeRow | undefined) => safeUrl(h?.photo) ?? "";
