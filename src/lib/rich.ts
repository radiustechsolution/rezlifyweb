/**
 * Words with a look of their own (colour, size, weight, font), kept beside a section's plain text:
 *   content.title = "Come as you are"
 *   content.rich.title = [{ t: "Come as " }, { t: "you", c: "#dc2626", w: 800 }, { t: " are" }]
 * Only the looks listed here exist. The API keeps the same list, so nothing else can be saved or drawn.
 */

export type SizeKey = "sm" | "lg" | "xl" | "xxl";
export type FontKey = "playfair" | "lora" | "montserrat" | "script";
export type Look = { c?: string; s?: SizeKey; w?: number; f?: FontKey; i?: boolean; u?: boolean };
export type Run = Look & { t: string };

export const SIZES: { key: SizeKey | null; label: string; em: number }[] = [
  { key: "sm", label: "Small", em: 0.85 },
  { key: null, label: "Normal", em: 1 },
  { key: "lg", label: "Large", em: 1.25 },
  { key: "xl", label: "Extra large", em: 1.6 },
  { key: "xxl", label: "Huge", em: 2.1 },
];
export const FONTS: { key: FontKey | null; label: string }[] = [
  { key: null, label: "Design font" },
  { key: "playfair", label: "Playfair Display" },
  { key: "lora", label: "Lora" },
  { key: "montserrat", label: "Montserrat" },
  { key: "script", label: "Dancing Script" },
];
export const WEIGHTS = [400, 500, 600, 700, 800];
export const SWATCHES = ["#111827", "#ffffff", "#4f6ef7", "#dc2626", "#b45309", "#15803d", "#7c3aed", "#6b7280"];

const SIZE_KEYS = new Set(["sm", "lg", "xl", "xxl"]);
const FONT_KEYS = new Set(["playfair", "lora", "montserrat", "script"]);

/** One run, cleaned to known looks. Null when it has no words. */
export function cleanRun(raw: unknown): Run | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.t !== "string" || r.t === "") return null;
  const run: Run = { t: r.t };
  if (typeof r.c === "string" && /^#[0-9a-f]{6}$/i.test(r.c)) run.c = r.c.toLowerCase();
  if (typeof r.s === "string" && SIZE_KEYS.has(r.s)) run.s = r.s as SizeKey;
  if (typeof r.w === "number" && WEIGHTS.includes(r.w)) run.w = r.w;
  if (typeof r.f === "string" && FONT_KEYS.has(r.f)) run.f = r.f as FontKey;
  if (r.i === true) run.i = true;
  if (r.u === true) run.u = true;
  return run;
}

export const hasLook = (run: Look): boolean => run.c !== undefined || run.s !== undefined || run.w !== undefined || run.f !== undefined || !!run.i || !!run.u;

/** The formatted version of a field, but only while it still says exactly what the plain text says. */
export function runsFor(content: Record<string, unknown>, key: string): Run[] | null {
  const plain = content[key];
  const rich = content.rich;
  if (typeof plain !== "string" || !rich || typeof rich !== "object") return null;
  const list = (rich as Record<string, unknown>)[key];
  if (!Array.isArray(list)) return null;
  const runs = list.map(cleanRun).filter((r): r is Run => r !== null);
  if (runs.length === 0 || runs.map((r) => r.t).join("") !== plain || !runs.some(hasLook)) return null;
  return runs;
}

/** The style one run draws with. Fonts come from variables set on the design's root. */
export function lookStyle(look: Look): Record<string, string | number> {
  const style: Record<string, string | number> = {};
  if (look.c) style.color = look.c;
  if (look.s) style.fontSize = `${SIZES.find((s) => s.key === look.s)?.em ?? 1}em`;
  if (look.w) style.fontWeight = look.w;
  if (look.f) style.fontFamily = `var(--rz-f-${look.f})`;
  if (look.i) style.fontStyle = "italic";
  if (look.u) style.textDecoration = "underline";
  return style;
}

export const sameLook = (a: Look, b: Look): boolean => a.c === b.c && a.s === b.s && a.w === b.w && a.f === b.f && !!a.i === !!b.i && !!a.u === !!b.u;

/**
 * Puts new words into a section's content. A key is a field of the section ("title") or of one item of a list ("items.2.name").
 * Formatted words keep their looks in a note beside the plain text, in the same object as the field; plain words need none.
 */
export function writeWords(content: Record<string, unknown>, key: string, value: string, runs: Run[] | null): Record<string, unknown> {
  const put = (target: Record<string, unknown>, field: string): Record<string, unknown> => {
    const { rich: before, ...rest } = target as Record<string, unknown> & { rich?: Record<string, unknown> };
    const rich: Record<string, unknown> = { ...(before && typeof before === "object" ? before : {}) };
    if (runs && runs.length > 0) rich[field] = runs;
    else delete rich[field];
    return { ...rest, [field]: value, ...(Object.keys(rich).length > 0 ? { rich } : {}) };
  };
  const m = /^items\.(\d+)\.([A-Za-z][A-Za-z0-9]*)$/.exec(key);
  if (!m) return put(content, key);
  const list = Array.isArray(content.items) ? [...(content.items as unknown[])] : [];
  const at = Number(m[1]);
  const item = list[at];
  if (!item || typeof item !== "object") return content;
  list[at] = put(item as Record<string, unknown>, m[2]);
  return { ...content, items: list };
}
