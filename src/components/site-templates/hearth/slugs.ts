/**
 * One short, stable name for each item in a list, taken from its title, so a shared link can point at it. The same title
 * twice gets -2, -3. Used by the messages and the books, so a link made on one page finds the item on another.
 */
export function slugsOf(titles: (string | undefined)[], fallback: string): string[] {
  const seen = new Map<string, number>();
  return titles.map((title, i) => {
    const base = (title ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || `${fallback}-${i + 1}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}
