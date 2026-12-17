/** Everything a book cover is made of. The cover is a plain description (a CoverSpec) that the screen draws as an SVG. */

export const COVER_W = 600;
export const COVER_H = 900;

export type LayoutKey = "goldblack" | "cream" | "block" | "minimal" | "behind" | "split" | "editorial" | "arch" | "abstract" | "bigtype" | "fullphoto" | "stripes" | "frame" | "circle" | "siderule";

export const COVER_LAYOUTS: { key: LayoutKey; label: string; photo: boolean }[] = [
  { key: "goldblack", label: "Dark and gold", photo: true },
  { key: "cream", label: "Cream serif", photo: true },
  { key: "block", label: "Colour block", photo: true },
  { key: "minimal", label: "White and spare", photo: true },
  { key: "behind", label: "Name behind you", photo: true },
  { key: "split", label: "Light and dark split", photo: true },
  { key: "editorial", label: "Editorial", photo: true },
  { key: "arch", label: "Arch", photo: true },
  { key: "abstract", label: "Abstract, no photo", photo: false },
  { key: "bigtype", label: "Big type", photo: false },
  { key: "fullphoto", label: "Full photo", photo: true },
  { key: "stripes", label: "Stripes", photo: false },
  { key: "frame", label: "Frame", photo: false },
  { key: "circle", label: "Circle", photo: true },
  { key: "siderule", label: "Side rule", photo: false },
];

export type Palette = { key: string; label: string; bg: string; ink: string; accent: string; light: string };

/** bg: the main surface. ink: text on it. accent: the highlight colour. light: the pale surface some layouts use. */
export const COVER_PALETTES: Palette[] = [
  { key: "midnight", label: "Midnight and gold", bg: "#12192b", ink: "#f2efe8", accent: "#c9a96a", light: "#ece8df" },
  { key: "navy", label: "Navy and sand", bg: "#1f3a5f", ink: "#f3ecdc", accent: "#d8b98a", light: "#f3ecdc" },
  { key: "teal", label: "Deep teal", bg: "#1d4f55", ink: "#f2efe8", accent: "#e3c98f", light: "#e9efee" },
  { key: "charcoal", label: "Charcoal and copper", bg: "#2a2a2c", ink: "#f0ece2", accent: "#d49a7a", light: "#ece8e2" },
  { key: "ivory", label: "Ivory and ink", bg: "#f3ecdc", ink: "#1f3a5f", accent: "#9a3b26", light: "#fbf7ee" },
  { key: "forest", label: "Forest and sand", bg: "#2f4a43", ink: "#efe9dc", accent: "#d9bd7e", light: "#e7d9c3" },
  { key: "slate", label: "Slate and ice", bg: "#26364a", ink: "#e9eef4", accent: "#9fb4cc", light: "#e8ecef" },
  { key: "black", label: "Black and white", bg: "#0e0e10", ink: "#ffffff", accent: "#bdbdbd", light: "#f2f2f2" },
];

export type CoverFont = { key: string; label: string; family: string; web?: string; weight: number; italic?: boolean; caps?: boolean; kind: "serif" | "sans" };

export const COVER_FONTS: CoverFont[] = [
  { key: "playfair", label: "Playfair Display", family: '"Playfair Display", Georgia, serif', web: "Playfair+Display:wght@500;700", weight: 700, kind: "serif" },
  { key: "cormorant", label: "Cormorant", family: '"Cormorant Garamond", Georgia, serif', web: "Cormorant+Garamond:wght@500;700", weight: 700, kind: "serif" },
  { key: "baskerville", label: "Baskerville", family: '"Libre Baskerville", Georgia, serif', web: "Libre+Baskerville:wght@400;700", weight: 700, kind: "serif" },
  { key: "lora", label: "Lora", family: "Lora, Georgia, serif", web: "Lora:wght@500;700", weight: 600, kind: "serif" },
  { key: "cinzel", label: "Cinzel", family: "Cinzel, Georgia, serif", web: "Cinzel:wght@500;700", weight: 600, kind: "serif", caps: true },
  { key: "montserrat", label: "Montserrat", family: "Montserrat, Arial, sans-serif", web: "Montserrat:wght@500;800", weight: 800, kind: "sans" },
  { key: "oswald", label: "Oswald", family: 'Oswald, "Arial Narrow", sans-serif', web: "Oswald:wght@500;700", weight: 700, kind: "sans", caps: true },
  { key: "bebas", label: "Bebas Neue", family: '"Bebas Neue", Impact, sans-serif', web: "Bebas+Neue", weight: 400, kind: "sans", caps: true },
  { key: "raleway", label: "Raleway", family: "Raleway, Arial, sans-serif", web: "Raleway:wght@400;700", weight: 700, kind: "sans" },
  { key: "poppins", label: "Poppins", family: "Poppins, Arial, sans-serif", web: "Poppins:wght@400;700", weight: 700, kind: "sans" },
];

export const fontOf = (key: string): CoverFont => COVER_FONTS.find((f) => f.key === key) ?? COVER_FONTS[0];

export type EffectKey = "grain" | "rays" | "bokeh" | "waves" | "lines" | "smoke";
export const COVER_EFFECTS: { key: EffectKey; label: string }[] = [
  { key: "grain", label: "Film grain" },
  { key: "rays", label: "Light rays" },
  { key: "bokeh", label: "Bokeh lights" },
  { key: "waves", label: "Flowing waves" },
  { key: "lines", label: "Geometric lines" },
  { key: "smoke", label: "Smoke and marble" },
];

/** A picture placed on the cover. x and y move it (-100 to 100), zoom scales it (1 is "just fills the space"). */
export type Placed = {
  src: string;
  w: number;
  h: number;
  x: number;
  y: number;
  zoom: number;
  /** The picture has had its background taken out (src is a PNG with see-through parts). */
  cut?: boolean;
  /** The other version of the same photo: the full original when cut is on, the cut-out when it is off. */
  alt?: { src: string; w: number; h: number };
  /** Where the cut-out sits inside the full original: x, y, width, height. */
  box?: [number, number, number, number];
};

export type CoverSpec = {
  layout: LayoutKey;
  palette: string;
  /** Own colours, when the preacher picks them by hand. */
  colours: { bg?: string; ink?: string; accent?: string };
  kicker: string;
  title: string;
  subtitle: string;
  author: string;
  /** Where the name sits, as a move from its usual place (cover units, 600 wide). */
  authorX: number;
  authorY: number;
  titleFont: string;
  bodyFont: string;
  /** How big the title and the subtitle are drawn, as a percentage of their usual size (70 to 120). */
  titleSize: number;
  subtitleSize: number;
  /** A second line of words under the subtitle, with its own size. */
  subtitle2: string;
  subtitle2Size: number;
  /** Draws the border lines (frames, rings and boxes) on the layouts that have them. */
  borders: boolean;
  background: (Placed & { dim: number }) | null;
  photo: Placed | null;
  showPhoto: boolean;
  effects: Record<EffectKey, number>;
};

export const DEFAULT_COVER: CoverSpec = {
  layout: "goldblack",
  palette: "midnight",
  colours: {},
  kicker: "A new book",
  title: "Your Book Title",
  subtitle: "A short line about your book",
  author: "Your Name",
  authorX: 0,
  authorY: 0,
  titleFont: "cinzel",
  bodyFont: "montserrat",
  titleSize: 100,
  subtitleSize: 100,
  subtitle2: "",
  subtitle2Size: 100,
  borders: true,
  background: null,
  photo: null,
  showPhoto: true,
  effects: { grain: 35, rays: 0, bokeh: 0, waves: 0, lines: 0, smoke: 0 },
};

export const paletteOf = (key: string): Palette => COVER_PALETTES.find((p) => p.key === key) ?? COVER_PALETTES[0];

/** The colours the cover is actually drawn with: the palette, with any hand-picked colours on top. */
export function coverColours(spec: CoverSpec): Palette {
  const p = paletteOf(spec.palette);
  return { ...p, bg: spec.colours.bg ?? p.bg, ink: spec.colours.ink ?? p.ink, accent: spec.colours.accent ?? p.accent };
}

const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (n: unknown, lo: number, hi: number, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d);
const text = (v: unknown, max: number, d: string) => (typeof v === "string" ? v.slice(0, max) : d);

function placed(raw: unknown): Placed | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.src !== "string" || !/^(data:image\/|https?:\/\/|\/)/.test(r.src)) return null;
  const out: Placed = { src: r.src, w: clamp(r.w, 1, 20000, 1000), h: clamp(r.h, 1, 20000, 1000), x: clamp(r.x, -100, 100, 0), y: clamp(r.y, -100, 100, 0), zoom: clamp(r.zoom, 1, 4, 1) };
  if (r.cut === true) out.cut = true;
  const a = r.alt && typeof r.alt === "object" ? (r.alt as Record<string, unknown>) : null;
  if (a && typeof a.src === "string" && /^(data:image\/|https?:\/\/|\/)/.test(a.src)) out.alt = { src: a.src, w: clamp(a.w, 1, 20000, 1000), h: clamp(a.h, 1, 20000, 1000) };
  if (Array.isArray(r.box) && r.box.length === 4 && r.box.every((n) => typeof n === "number" && Number.isFinite(n))) out.box = r.box as [number, number, number, number];
  return out;
}

/** Makes a safe, complete spec out of anything that was saved earlier. */
export function normalizeCover(raw: unknown): CoverSpec {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_COVER;
  const colours: CoverSpec["colours"] = {};
  const c = r.colours && typeof r.colours === "object" ? (r.colours as Record<string, unknown>) : {};
  for (const k of ["bg", "ink", "accent"] as const) if (typeof c[k] === "string" && HEX.test(c[k] as string)) colours[k] = c[k] as string;
  const e = r.effects && typeof r.effects === "object" ? (r.effects as Record<string, unknown>) : {};
  const effects = { ...d.effects };
  for (const { key } of COVER_EFFECTS) if (key in e) effects[key] = clamp(e[key], 0, 100, 0);
  const bg = placed(r.background);
  const bgRaw = r.background && typeof r.background === "object" ? (r.background as Record<string, unknown>) : {};
  return {
    layout: COVER_LAYOUTS.some((l) => l.key === r.layout) ? (r.layout as LayoutKey) : d.layout,
    palette: COVER_PALETTES.some((p) => p.key === r.palette) ? (r.palette as string) : d.palette,
    colours,
    kicker: text(r.kicker, 60, d.kicker),
    title: text(r.title, 90, d.title),
    subtitle: text(r.subtitle, 240, d.subtitle),
    author: text(r.author, 60, d.author),
    authorX: clamp(r.authorX, -300, 300, 0),
    authorY: clamp(r.authorY, -420, 420, 0),
    titleFont: COVER_FONTS.some((f) => f.key === r.titleFont) ? (r.titleFont as string) : d.titleFont,
    bodyFont: COVER_FONTS.some((f) => f.key === r.bodyFont) ? (r.bodyFont as string) : d.bodyFont,
    titleSize: clamp(r.titleSize, 70, 120, 100),
    subtitleSize: clamp(r.subtitleSize, 70, 120, 100),
    subtitle2: text(r.subtitle2, 240, ""),
    subtitle2Size: clamp(r.subtitle2Size, 70, 120, 100),
    borders: r.borders !== false,
    background: bg ? { ...bg, dim: clamp(bgRaw.dim, -80, 90, 30) } : null,
    photo: placed(r.photo),
    showPhoto: r.showPhoto !== false,
    effects,
  };
}

/* ---------- fonts ---------- */

let fontsReady: Promise<void> | null = null;
/** Brings in the web fonts once, and waits (up to six seconds) until they can be drawn. Without them the system fonts stand in. */
export function loadCoverFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (!fontsReady) {
    const web = COVER_FONTS.filter((f) => f.web);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${web.map((f) => `family=${f.web}`).join("&")}&display=swap`;
    const arrived = new Promise<void>((done) => { link.onload = () => done(); link.onerror = () => done(); });
    document.head.appendChild(link);
    fontsReady = arrived.then(() => Promise.all(web.map((f) => document.fonts.load(`${f.weight} 40px ${f.family}`).catch(() => []))).then(() => undefined));
  }
  return Promise.race([fontsReady, new Promise<void>((done) => setTimeout(done, 6000))]);
}

/* ---------- fitting words into a width ---------- */

let ruler: CanvasRenderingContext2D | null = null;
function measure(textValue: string, font: CoverFont, size: number, tracking: number, italic: boolean): number {
  if (typeof document !== "undefined") {
    ruler ??= document.createElement("canvas").getContext("2d");
    if (ruler) {
      ruler.font = `${italic ? "italic " : ""}${font.weight} ${size}px ${font.family}`;
      return ruler.measureText(textValue).width + tracking * Math.max(0, textValue.length - 1);
    }
  }
  return textValue.length * size * 0.56 + tracking * Math.max(0, textValue.length - 1);
}

export type FittedText = { lines: string[]; size: number; lineHeight: number; extra?: FittedText };

/** Breaks a title into lines that fit the width and picks the biggest size that keeps it within the allowed lines and height. */
export function fitText(value: string, font: CoverFont, opts: { width: number; maxLines: number; maxSize: number; minSize: number; tracking?: number; italic?: boolean; caps?: boolean; lineHeight?: number; maxHeight?: number }): FittedText {
  const words = (opts.caps ? value.toUpperCase() : value).split(/\s+/).filter(Boolean);
  const lineHeight = opts.lineHeight ?? 1.08;
  const tracking = opts.tracking ?? 0;
  if (words.length === 0) return { lines: [], size: opts.minSize, lineHeight };
  let last: FittedText = { lines: [words.join(" ")], size: opts.minSize, lineHeight };
  for (let size = opts.maxSize; size >= opts.minSize; size -= 2) {
    const t = tracking * (size / opts.maxSize);
    const lines: string[] = [];
    let current = "";
    let tooWide = false;
    for (const w of words) {
      const tryLine = current ? `${current} ${w}` : w;
      if (measure(tryLine, font, size, t, !!opts.italic) <= opts.width || !current) {
        current = tryLine;
        if (!lines.length && measure(current, font, size, t, !!opts.italic) > opts.width && words.length === 1) tooWide = true;
      } else {
        lines.push(current);
        current = w;
      }
    }
    lines.push(current);
    const widest = Math.max(...lines.map((l) => measure(l, font, size, t, !!opts.italic)));
    last = { lines, size, lineHeight };
    const heightOk = opts.maxHeight === undefined || lines.length * size * lineHeight <= opts.maxHeight;
    if (lines.length <= opts.maxLines && widest <= opts.width && heightOk && !tooWide) return last;
  }
  return last;
}

/* ---------- repeatable randomness for the effects ---------- */

export function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A picture's size and offset so it fills a frame, then zooms and moves by the spec's numbers. */
export function placeIn(p: Placed, fw: number, fh: number): { w: number; h: number; x: number; y: number } {
  const base = Math.max(fw / p.w, fh / p.h);
  const w = p.w * base * p.zoom;
  const h = p.h * base * p.zoom;
  const spareX = Math.max(0, w - fw);
  const spareY = Math.max(0, h - fh);
  return { w, h, x: -spareX / 2 - (p.x / 100) * (spareX / 2), y: -spareY / 2 - (p.y / 100) * (spareY / 2) };
}
