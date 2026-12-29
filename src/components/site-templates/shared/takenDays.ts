import type { PublishedSite } from "@/lib/server/sites";

type Row = { name?: unknown; text?: unknown };

/**
 * Every taken day on the website. A date marked on any calendar is crossed out on all of them,
 * so the one on the home page and the one on the booking page never disagree.
 */
export function takenDays(site: PublishedSite): string[] {
  const rows = site.pages
    .flatMap((p) => p.sections)
    .filter((s) => s.type === "booking" && s.variant === "calendar")
    .flatMap((s) => (Array.isArray(s.content.items) ? (s.content.items as Row[]) : []));
  // A row is a taken day unless it says it is open.
  return Array.from(new Set(rows.filter((r) => r?.name && !/open|free/i.test(String(r.text ?? ""))).map((r) => String(r.name))));
}
