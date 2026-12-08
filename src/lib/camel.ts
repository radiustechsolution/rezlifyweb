/**
 * The API speaks snake_case; the pages speak camelCase. A section's words, options and an owner's
 * colour choices keep their own keys exactly as saved (they are the owner's data, not field names).
 */
const KEEP = new Set(["content", "settings", "colors"]);

export function camelKeys<T>(value: unknown): T {
  return convert(value) as T;
}

function convert(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(convert);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()), KEEP.has(key) ? inner : convert(inner)]),
    );
  }
  return value;
}
