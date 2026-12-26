import type { PublishedSite } from "@/lib/server/sites";
import { text } from "../anchor/helpers";

/** "14:00" as "2:00 pm". */
export function clock(value: string): string {
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

const valid = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** The times a client can ask for: every hour from when the booking section says you open until you close. */
export function salonTimes(site: PublishedSite): string[] {
  const booking = site.pages.flatMap((p) => p.sections).find((s) => s.type === "booking" && s.variant !== "prayer");
  const c = (booking?.content ?? {}) as Record<string, unknown>;
  const opens = valid(text(c, "opens")) ? text(c, "opens") : "09:00";
  const closes = valid(text(c, "closes")) ? text(c, "closes") : "18:00";
  const out: string[] = [];
  for (let h = Number(opens.slice(0, 2)); h < Number(closes.slice(0, 2)) && out.length < 24; h++) out.push(`${String(h).padStart(2, "0")}:${opens.slice(3)}`);
  return out;
}

/** The names on the price list, for the service choices. */
export function salonServices(site: PublishedSite): string[] {
  const names = site.pages.flatMap((p) => p.sections).filter((s) => s.type === "pricing").flatMap((s) => (Array.isArray(s.content.items) ? (s.content.items as { name?: unknown }[]) : []).map((r) => (typeof r.name === "string" ? r.name.trim() : "")));
  return [...new Set(names.filter(Boolean))].slice(0, 30);
}
