/** Draws a logo (a mark in a shape, with the business name) onto a canvas. All in the browser, nothing to download. */
import { LOGO_ICONS } from "./logo-icons";

export { LOGO_ICONS, LOGO_ICON_GROUPS } from "./logo-icons";

export type LogoShape = "circle" | "rounded" | "square" | "leaf" | "hexagon" | "diamond" | "shield" | "none";
export type LogoLayout = "side" | "stacked" | "icon" | "text";
export type LogoMark = "icon" | "letter" | "picture";
/** A picture the owner uploaded: drawn as it is, or filling the shape. */
export type LogoFit = "free" | "shape";
export type LogoFill = "solid" | "gradient" | "outline";

/** Everything that makes the logo, kept with the website so Edit can open it again. Keep keys one word (no underscores). */
export type LogoSpec = {
  v: 2;
  mark: LogoMark;
  /** The owner's uploaded picture (its address), used when the mark is a picture. */
  picture: string;
  picFit: LogoFit;
  picSize: number; // percent
  picClean: boolean; // take the plain background off
  picTol: number; // how much counts as background
  picMono: boolean; // one colour (the icon colour)
  icon: string;
  letter: string;
  letterFont: string;
  letterSize: number; // percent of the shape
  iconSize: number; // percent of the shape
  iconWeight: number; // line thickness, in tenths (18 = 1.8)
  layout: LogoLayout;
  shape: LogoShape;
  fill: LogoFill;
  shapeColor: string;
  shapeColor2: string;
  angle: number; // 135, 90 or 0
  iconColor: string;
  shadow: boolean;
  text: string;
  font: string;
  textColor: string;
  textSize: number; // percent
  spacing: number; // extra space between letters, in px
  caps: boolean;
  gap: number; // space between the mark and the name
  fav: boolean; // the browser icon follows this mark
};

export const LOGO_FONTS: { key: string; label: string; css: (px: number) => string }[] = [
  { key: "modern", label: "Modern", css: (px) => `800 ${px}px ${modernFamily()}` },
  { key: "classic", label: "Classic", css: (px) => `700 ${px}px Georgia, "Times New Roman", serif` },
  { key: "elegant", label: "Elegant", css: (px) => `italic 600 ${px}px "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif` },
  { key: "friendly", label: "Friendly", css: (px) => `700 ${px}px "Trebuchet MS", "Segoe UI", sans-serif` },
  { key: "round", label: "Rounded", css: (px) => `800 ${px}px ui-rounded, "Arial Rounded MT Bold", "Varela Round", "Trebuchet MS", sans-serif` },
  { key: "bold", label: "Heavy", css: (px) => `900 ${px}px Impact, "Arial Black", sans-serif` },
  { key: "narrow", label: "Narrow", css: (px) => `700 ${px}px "Arial Narrow", "Roboto Condensed", "Helvetica Neue", sans-serif` },
  { key: "humanist", label: "Humanist", css: (px) => `600 ${px}px "Gill Sans", Calibri, "Segoe UI", sans-serif` },
  { key: "script", label: "Script", css: (px) => `italic 700 ${px}px "Snell Roundhand", "Brush Script MT", "Segoe Script", cursive` },
  { key: "type", label: "Typewriter", css: (px) => `700 ${px}px "Courier New", monospace` },
];

export const LOGO_SHAPES: { key: LogoShape; label: string }[] = [
  { key: "circle", label: "Circle" },
  { key: "rounded", label: "Rounded" },
  { key: "square", label: "Square" },
  { key: "leaf", label: "Leaf" },
  { key: "hexagon", label: "Hexagon" },
  { key: "diamond", label: "Diamond" },
  { key: "shield", label: "Shield" },
  { key: "none", label: "None" },
];

export const LOGO_PALETTES: { label: string; shape: string; shape2: string; icon: string; text: string }[] = [
  { label: "Forest", shape: "#054F31", shape2: "#0B7A4B", icon: "#FFFFFF", text: "#054F31" },
  { label: "Night", shape: "#111827", shape2: "#374151", icon: "#F5B52E", text: "#111827" },
  { label: "Ember", shape: "#C2410C", shape2: "#EA580C", icon: "#FFFFFF", text: "#C2410C" },
  { label: "Ocean", shape: "#1D4ED8", shape2: "#0EA5E9", icon: "#FFFFFF", text: "#1D4ED8" },
  { label: "Rose", shape: "#BE185D", shape2: "#E11D74", icon: "#FFFFFF", text: "#BE185D" },
  { label: "Plum", shape: "#5B21B6", shape2: "#7C3AED", icon: "#FFFFFF", text: "#5B21B6" },
  { label: "Slate", shape: "#334155", shape2: "#64748B", icon: "#FFFFFF", text: "#334155" },
  { label: "Gold", shape: "#F5B52E", shape2: "#F59E0B", icon: "#1C1917", text: "#1C1917" },
];

export const DEFAULT_LOGO: LogoSpec = {
  v: 2,
  mark: "icon",
  picture: "",
  picFit: "free",
  picSize: 100,
  picClean: false,
  picTol: 30,
  picMono: false,
  icon: "chef-hat",
  letter: "",
  letterFont: "modern",
  letterSize: 56,
  iconSize: 54,
  iconWeight: 18,
  layout: "side",
  shape: "circle",
  fill: "solid",
  shapeColor: LOGO_PALETTES[0].shape,
  shapeColor2: LOGO_PALETTES[0].shape2,
  angle: 135,
  iconColor: LOGO_PALETTES[0].icon,
  shadow: false,
  text: "",
  font: "modern",
  textColor: LOGO_PALETTES[0].text,
  textSize: 100,
  spacing: 0,
  caps: false,
  gap: 32,
  fav: true,
};

/** Ready-made looks to start from. Each changes only what it names. */
export const LOGO_STYLES: { label: string; patch: Partial<LogoSpec> }[] = [
  { label: "Forest badge", patch: { mark: "icon", shape: "circle", fill: "solid", shapeColor: "#054F31", iconColor: "#FFFFFF", textColor: "#054F31", font: "modern", caps: false, spacing: 0, iconSize: 54 } },
  { label: "Night and gold", patch: { mark: "icon", shape: "rounded", fill: "gradient", shapeColor: "#111827", shapeColor2: "#374151", iconColor: "#F5B52E", textColor: "#111827", font: "classic", caps: false, spacing: 0, iconSize: 54 } },
  { label: "Monogram", patch: { mark: "letter", shape: "rounded", fill: "solid", shapeColor: "#1C1917", iconColor: "#F5E6C8", textColor: "#1C1917", letterFont: "classic", font: "classic", caps: false, spacing: 0, letterSize: 58 } },
  { label: "Bold initial", patch: { mark: "letter", shape: "square", fill: "solid", shapeColor: "#1D4ED8", iconColor: "#FFFFFF", textColor: "#1D4ED8", letterFont: "bold", font: "bold", caps: true, spacing: 2, letterSize: 62 } },
  { label: "Ring", patch: { mark: "letter", shape: "circle", fill: "outline", shapeColor: "#054F31", iconColor: "#054F31", textColor: "#054F31", letterFont: "elegant", font: "elegant", caps: false, spacing: 0, letterSize: 56 } },
  { label: "Honey hexagon", patch: { mark: "icon", shape: "hexagon", fill: "gradient", shapeColor: "#F5B52E", shapeColor2: "#F59E0B", iconColor: "#1C1917", textColor: "#1C1917", font: "round", caps: false, spacing: 0, iconSize: 52 } },
  { label: "Ocean", patch: { mark: "icon", shape: "circle", fill: "gradient", shapeColor: "#1D4ED8", shapeColor2: "#0EA5E9", iconColor: "#FFFFFF", textColor: "#1D4ED8", font: "friendly", caps: false, spacing: 0, iconSize: 54 } },
  { label: "Leaf", patch: { mark: "icon", shape: "leaf", fill: "solid", shapeColor: "#0B7A4B", iconColor: "#FFFFFF", textColor: "#054F31", font: "humanist", caps: false, spacing: 0, iconSize: 54 } },
  { label: "Plain mark", patch: { mark: "icon", shape: "none", fill: "solid", shapeColor: "#054F31", textColor: "#054F31", font: "modern", caps: true, spacing: 3, layout: "stacked" } },
  { label: "Plum diamond", patch: { mark: "letter", shape: "diamond", fill: "gradient", shapeColor: "#5B21B6", shapeColor2: "#7C3AED", iconColor: "#FFFFFF", textColor: "#5B21B6", letterFont: "round", font: "round", caps: false, spacing: 0, letterSize: 50 } },
  { label: "Shield", patch: { mark: "icon", shape: "shield", fill: "solid", shapeColor: "#334155", iconColor: "#FFFFFF", textColor: "#334155", font: "narrow", caps: true, spacing: 3, iconSize: 50 } },
  { label: "Script", patch: { mark: "letter", shape: "circle", fill: "solid", shapeColor: "#BE185D", iconColor: "#FFFFFF", textColor: "#BE185D", letterFont: "script", font: "script", caps: false, spacing: 0, letterSize: 64 } },
];

/** Fills in anything missing or odd in a saved recipe, so older or half-saved ones still open. */
export function normalizeSpec(raw: unknown, title: string): LogoSpec {
  const base: LogoSpec = { ...DEFAULT_LOGO, text: title };
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const out = { ...base } as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_LOGO) as (keyof LogoSpec)[]) {
    const want = typeof DEFAULT_LOGO[key];
    const got = r[key];
    if (got === undefined || got === null) continue;
    if (want === "number") {
      const n = Number(got);
      if (Number.isFinite(n)) out[key] = n;
    } else if (want === "boolean") out[key] = got === true || got === 1 || got === "1" || got === "true";
    else if (want === "string") out[key] = String(got);
  }
  if (!LOGO_SHAPES.some((s) => s.key === out.shape)) out.shape = base.shape;
  if (!["side", "stacked", "icon", "text"].includes(out.layout as string)) out.layout = base.layout;
  if (!["solid", "gradient", "outline"].includes(out.fill as string)) out.fill = base.fill;
  if (out.mark !== "letter" && out.mark !== "picture") out.mark = "icon";
  if (out.picFit !== "shape") out.picFit = "free";
  out.picSize = Math.min(160, Math.max(40, Number(out.picSize) || 100));
  out.picTol = Math.min(80, Math.max(5, Number(out.picTol) || 30));
  if (out.mark === "picture" && !out.picture) out.mark = "icon";
  if (typeof r.text !== "string") out.text = title;
  return out as LogoSpec;
}

/** The page's own font, so "Modern" matches the builder. Falls back to the system font. */
function modernFamily(): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta").trim();
    return v ? `${v}, system-ui, sans-serif` : "system-ui, sans-serif";
  } catch {
    return "system-ui, sans-serif";
  }
}

const BOX = 220; // the mark's square, in canvas pixels
const FALLBACK_FONT = LOGO_FONTS[0];

const fontOf = (key: string) => LOGO_FONTS.find((f) => f.key === key) ?? FALLBACK_FONT;

/** Whether the logo has a mark to draw (a "name only" logo does not). */
export const hasMark = (spec: LogoSpec, art?: CanvasImageSource | null) =>
  spec.layout !== "text" && (spec.mark === "icon" || (spec.mark === "picture" ? !!art : spec.letter.trim().length > 0));

/** The room the mark takes: a square, except a picture drawn as it is, which keeps its own shape. */
function markDims(spec: LogoSpec, art?: CanvasImageSource | null): { w: number; h: number } {
  if (spec.mark !== "picture" || !art) return { w: BOX, h: BOX };
  if (spec.picFit === "shape" && spec.shape !== "none") return { w: BOX, h: BOX };
  const aw = (art as HTMLCanvasElement).width || BOX;
  const ah = (art as HTMLCanvasElement).height || BOX;
  const ratio = Math.min(3, Math.max(0.4, aw / ah));
  let h = BOX * (spec.picSize / 100);
  let w = h * ratio;
  if (w > BOX * 2.4) { w = BOX * 2.4; h = w / ratio; }
  return { w, h };
}

/** Width of a line of text, with the extra space between letters. */
function measure(ctx: CanvasRenderingContext2D, text: string, spacing: number): number {
  if (!spacing) return ctx.measureText(text).width;
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + spacing;
  return w - spacing;
}

/** Draws text starting at x (left edge). */
function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  ctx.textAlign = "left";
  if (!spacing) return void ctx.fillText(text, x, y);
  let at = x;
  for (const ch of text) {
    ctx.fillText(ch, at, y);
    at += ctx.measureText(ch).width + spacing;
  }
}

/** Draws the logo, sizing the canvas to fit it. */
export function drawLogo(canvas: HTMLCanvasElement, spec: LogoSpec, art?: CanvasImageSource | null): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const font = fontOf(spec.font);
  const text = spec.caps ? spec.text.trim().toUpperCase() : spec.text.trim();
  const mark = hasMark(spec, art);
  const { w: mw, h: mh } = markDims(spec, art);
  const showText = (spec.layout !== "icon" || !mark) && text.length > 0;
  const stacked = spec.layout === "stacked" && mark;
  const textPx = Math.round((stacked ? 84 : 104) * (spec.textSize / 100));
  const gap = spec.gap;
  const pad = spec.shadow ? 44 : 24;

  ctx.font = font.css(textPx);
  const textW = showText ? Math.ceil(measure(ctx, text, spec.spacing)) : 0;

  let w: number;
  let h: number;
  if (!showText) {
    w = mw + pad * 2;
    h = mh + pad * 2;
  } else if (!mark) {
    w = textW + pad * 2;
    h = textPx * 1.3 + pad * 2;
  } else if (stacked) {
    w = Math.max(mw, textW) + pad * 2;
    h = mh + gap * 0.6 + textPx * 1.2 + pad * 2;
  } else {
    w = mw + gap + textW + pad * 2;
    h = Math.max(mh, textPx * 1.3) + pad * 2;
  }
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);

  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = "middle";
  const rowH = h - pad * 2;
  if (!mark) {
    if (!showText) return;
    ctx.font = font.css(textPx);
    ctx.fillStyle = spec.textColor;
    drawText(ctx, text, pad, h / 2 + textPx * 0.04, spec.spacing);
    return;
  }
  const boxX = stacked && showText ? (w - mw) / 2 : pad;
  const boxY = stacked || !showText ? pad : pad + (rowH - mh) / 2;
  drawMark(ctx, spec, boxX, boxY, BOX, art, mw, mh);

  if (showText) {
    ctx.font = font.css(textPx);
    ctx.fillStyle = spec.textColor;
    if (stacked) {
      drawText(ctx, text, (w - textW) / 2, pad + mh + gap * 0.6 + (textPx * 1.2) / 2, spec.spacing);
    } else {
      drawText(ctx, text, pad + mw + gap, h / 2 + textPx * 0.04, spec.spacing);
    }
  }
}

/** Just the mark, as a square of the given size: used for the browser icon and the small previews. */
export function drawMarkSquare(canvas: HTMLCanvasElement, spec: LogoSpec, px: number, art?: CanvasImageSource | null): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = px;
  canvas.height = px;
  ctx.clearRect(0, 0, px, px);
  const pad = px * 0.04;
  const { w, h } = markDims(spec, art);
  const s = (px - pad * 2) / Math.max(w, h);
  ctx.save();
  ctx.translate((px - w * s) / 2, (px - h * s) / 2);
  ctx.scale(s, s);
  drawMark(ctx, { ...spec, shadow: false }, 0, 0, BOX, art, w, h);
  ctx.restore();
}

function paint(ctx: CanvasRenderingContext2D, spec: LogoSpec, size: number): string | CanvasGradient {
  if (spec.fill !== "gradient") return spec.shapeColor;
  const a = (spec.angle * Math.PI) / 180;
  const c = size / 2;
  const dx = Math.cos(a) * c;
  const dy = Math.sin(a) * c;
  const g = ctx.createLinearGradient(c - dx, c - dy, c + dx, c + dy);
  g.addColorStop(0, spec.shapeColor);
  g.addColorStop(1, spec.shapeColor2);
  return g;
}

function shapePath(shape: LogoShape, size: number, inset: number): Path2D {
  const p = new Path2D();
  const a = inset;
  const b = size - inset;
  const w = b - a;
  const round = (r: number | number[]) => p.roundRect(a, a, w, w, r);
  switch (shape) {
    case "circle":
      p.arc(size / 2, size / 2, w / 2, 0, Math.PI * 2);
      break;
    case "rounded":
      round(w * 0.26);
      break;
    case "leaf":
      round([w * 0.5, w * 0.08, w * 0.5, w * 0.08]);
      break;
    case "hexagon": {
      const r = w / 2;
      for (let i = 0; i < 6; i++) {
        const t = (Math.PI / 3) * i - Math.PI / 2;
        const x = size / 2 + r * Math.cos(t);
        const y = size / 2 + r * Math.sin(t);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      p.closePath();
      break;
    }
    case "diamond": {
      const r = w / 2;
      p.moveTo(size / 2, size / 2 - r);
      p.lineTo(size / 2 + r, size / 2);
      p.lineTo(size / 2, size / 2 + r);
      p.lineTo(size / 2 - r, size / 2);
      p.closePath();
      break;
    }
    case "shield": {
      const s = (x: number) => a + x * w;
      p.moveTo(s(0.5), s(0));
      p.lineTo(s(1), s(0.14));
      p.lineTo(s(1), s(0.52));
      p.quadraticCurveTo(s(1), s(0.86), s(0.5), s(1));
      p.quadraticCurveTo(s(0), s(0.86), s(0), s(0.52));
      p.lineTo(s(0), s(0.14));
      p.closePath();
      break;
    }
    default:
      round(0);
  }
  return p;
}

/** The owner's picture: as it is (its own shape, no frame) or filling the chosen shape. */
function drawPicture(ctx: CanvasRenderingContext2D, spec: LogoSpec, x: number, y: number, size: number, art: CanvasImageSource, w: number, h: number) {
  const aw = (art as HTMLCanvasElement).width || size;
  const ah = (art as HTMLCanvasElement).height || size;
  ctx.save();
  ctx.translate(x, y);
  if (spec.picFit === "shape" && spec.shape !== "none") {
    const edge = SOFT.has(spec.shape) ? 7 : 0;
    const path = shapePath(spec.shape, size, edge + (SOFT.has(spec.shape) ? 6 : 0));
    ctx.save();
    if (spec.shadow) { ctx.shadowColor = "rgba(0,0,0,0.28)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 9; }
    ctx.fillStyle = paint(ctx, spec, size);
    ctx.fill(path);
    if (SOFT.has(spec.shape)) { ctx.shadowColor = "transparent"; ctx.lineWidth = 12; ctx.lineJoin = "round"; ctx.strokeStyle = paint(ctx, spec, size); ctx.stroke(path); }
    ctx.restore();
    ctx.clip(path);
    // Fill the shape (cover), then scale around the middle: under 100% leaves a rim of the shape colour.
    const cover = Math.max(size / aw, size / ah) * (spec.picSize / 100);
    const dw = aw * cover;
    const dh = ah * cover;
    ctx.drawImage(art, (size - dw) / 2, (size - dh) / 2, dw, dh);
  } else {
    if (spec.shadow) { ctx.shadowColor = "rgba(0,0,0,0.28)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 9; }
    ctx.drawImage(art, 0, 0, w, h);
  }
  ctx.restore();
}

/* ------------------------------ the owner's picture ------------------------------ */

const PICTURE_MAX = 800;

function loadImage(src: string, cors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That picture could not be opened."));
    img.src = src;
  });
}

function toCanvas(img: HTMLImageElement): HTMLCanvasElement {
  // An SVG with no size of its own reports 0: give it room to draw in.
  const nw = img.naturalWidth || 512;
  const nh = img.naturalHeight || 512;
  const k = Math.min(1, PICTURE_MAX / Math.max(nw, nh)) || 1;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(nw * k));
  c.height = Math.max(1, Math.round(nh * k));
  c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** A picture from the owner's computer, as a canvas no bigger than 800 pixels, so it stays light. */
export async function readPicture(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    return toCanvas(await loadImage(url, false));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A picture saved earlier, opened again. Null when the address does not allow it to be edited here. */
export async function pictureFromUrl(url: string): Promise<HTMLCanvasElement | null> {
  try {
    const c = toCanvas(await loadImage(url, true));
    c.getContext("2d")?.getImageData(0, 0, 1, 1); // throws if the browser will not let this page change the picture
    return c;
  } catch {
    return null;
  }
}

const hexRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Makes the plain background around a picture see-through: whatever joins the edges and looks like the corners. */
function removeBackdrop(d: Uint8ClampedArray, w: number, h: number, tol: number) {
  const at = (x: number, y: number) => (y * w + x) * 4;
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].filter((i) => d[i + 3] > 200);
  if (corners.length < 2) return; // already see-through
  const bg = [0, 1, 2].map((c) => corners.reduce((sum, i) => sum + d[i + c], 0) / corners.length);
  const dist = (i: number) => Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2]));
  const gone = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const k = y * w + x;
    if (gone[k] || dist(k * 4) > tol) return;
    gone[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const k = stack.pop() as number;
    const x = k % w;
    const y = (k - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  for (let k = 0; k < gone.length; k++) if (gone[k]) d[k * 4 + 3] = 0;
  // A soft edge: pixels touching the removed area that are nearly background fade out instead of keeping a halo.
  const soft = tol * 1.7;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const k = y * w + x;
      if (gone[k] || !(gone[k - 1] || gone[k + 1] || gone[k - w] || gone[k + w])) continue;
      const dd = dist(k * 4);
      if (dd < soft) d[k * 4 + 3] = Math.round(255 * Math.max(0, (dd - tol) / (soft - tol)));
    }
  }
}

/** The picture with what the owner asked for done to it. The original is left alone. */
export function prepPicture(src: HTMLCanvasElement, spec: LogoSpec): HTMLCanvasElement {
  if (!spec.picClean && !spec.picMono) return src;
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  if (spec.picClean) removeBackdrop(d, c.width, c.height, spec.picTol);
  if (spec.picMono) {
    const [r, g, b] = hexRgb(spec.iconColor);
    let clear = false;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { clear = true; break; }
    for (let i = 0; i < d.length; i += 4) {
      // A picture with nothing see-through is a dark mark on a light page: its darkness becomes the ink.
      if (!clear) d[i + 3] = Math.round(255 - (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114));
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Corners that are drawn with a thick round-joined edge, so the points are soft. */
const SOFT = new Set<LogoShape>(["hexagon", "diamond", "shield"]);

function drawMark(ctx: CanvasRenderingContext2D, spec: LogoSpec, x: number, y: number, size: number, art?: CanvasImageSource | null, w = size, h = size) {
  if (spec.mark === "picture") {
    if (art) drawPicture(ctx, spec, x, y, size, art, w, h);
    return;
  }
  const bare = spec.shape === "none";
  const outline = spec.fill === "outline" && !bare;
  const ink = bare || outline ? paint(ctx, { ...spec, fill: bare ? spec.fill : "solid" }, size) : spec.iconColor;
  ctx.save();
  ctx.translate(x, y);
  if (!bare) {
    const edge = outline ? 8 : SOFT.has(spec.shape) ? 7 : 0;
    const path = shapePath(spec.shape, size, edge + (outline ? 4 : 0) + (SOFT.has(spec.shape) ? 6 : 0));
    ctx.save();
    if (spec.shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 9;
    }
    if (outline) {
      ctx.lineWidth = 12;
      ctx.lineJoin = "round";
      ctx.strokeStyle = paint(ctx, spec, size);
      ctx.stroke(path);
    } else {
      ctx.fillStyle = paint(ctx, spec, size);
      ctx.fill(path);
      if (SOFT.has(spec.shape)) {
        ctx.shadowColor = "transparent";
        ctx.lineWidth = 12;
        ctx.lineJoin = "round";
        ctx.strokeStyle = paint(ctx, spec, size);
        ctx.stroke(path);
      }
    }
    ctx.restore();
  } else if (spec.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 9;
  }
  if (spec.mark === "letter") drawLetter(ctx, spec, size, ink, bare);
  else drawIcon(ctx, spec, size, ink, bare);
  ctx.restore();
}

function drawIcon(ctx: CanvasRenderingContext2D, spec: LogoSpec, size: number, ink: string | CanvasGradient, bare: boolean) {
  const icon = LOGO_ICONS.find((i) => i.key === spec.icon) ?? LOGO_ICONS[0];
  const frac = bare ? Math.min(0.94, (spec.iconSize / 100) * 1.7) : spec.iconSize / 100;
  const scale = (size * frac) / 24;
  ctx.save();
  ctx.translate(size / 2 - 12 * scale, size / 2 - 12 * scale);
  ctx.scale(scale, scale);
  ctx.lineWidth = spec.iconWeight / 10;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = ink;
  for (const d of icon.paths) ctx.stroke(new Path2D(d));
  ctx.restore();
}

function drawLetter(ctx: CanvasRenderingContext2D, spec: LogoSpec, size: number, ink: string | CanvasGradient, bare: boolean) {
  const letters = (spec.caps ? spec.letter.toUpperCase() : spec.letter).trim().slice(0, 3);
  if (!letters) return;
  const font = fontOf(spec.letterFont);
  const frac = bare ? Math.min(0.98, (spec.letterSize / 100) * 1.45) : spec.letterSize / 100;
  let px = size * frac * (letters.length > 2 ? 0.7 : letters.length > 1 ? 0.84 : 1);
  ctx.font = font.css(px);
  const room = size * (bare ? 0.98 : 0.8);
  const w = ctx.measureText(letters).width;
  if (w > room) {
    px = (px * room) / w;
    ctx.font = font.css(px);
  }
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Capitals sit a touch low in the line box; nudge them up so they look centred.
  ctx.fillText(letters, size / 2, size / 2 + px * 0.04);
}

/** The finished logo as a PNG file ready to upload. */
export function logoFile(canvas: HTMLCanvasElement, name = "logo.png"): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: "image/png" })) : reject(new Error("The logo could not be made."))), "image/png");
  });
}
