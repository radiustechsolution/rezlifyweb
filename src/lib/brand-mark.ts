import type { CSSProperties } from "react";
import { BRAND_ICONS } from "@/lib/brand-icons";
import { readable } from "@/lib/color";

/**
 * A webpage's logo and tab icon. Owners can upload pictures, or make an icon here: letters or an
 * icon from the set, on a background colour (or two), in a shape. The icon is kept as settings and
 * drawn as an SVG, so it stays sharp and changes with the page.
 */

export type MarkFont = "sans" | "serif" | "rounded" | "mono";
export type MarkShape = "square" | "rounded" | "squircle" | "circle";
export type MarkBg = "solid" | "gradient" | "none";

export type BrandMark = {
  kind: "text" | "icon";
  /** 1 to 3 letters or numbers. */
  text: string;
  /** A name from BRAND_ICONS. */
  icon: string;
  font: MarkFont;
  bg: MarkBg;
  /** Background colour (#RRGGBB); null: the page's colour. */
  color: string | null;
  /** The gradient's second colour; null: a darker shade of the first. */
  color2: string | null;
  /** The letters' or icon's colour; null: white or near-black, whichever reads on the background. */
  fg: string | null;
  shape: MarkShape;
  /** How much of the shape the letters or icon fill, 40 to 90 (%). */
  scale: number;
};

/** shop: their business photo; upload: their own picture; mark: an icon made here. */
export type LogoType = "shop" | "upload" | "mark";
/** auto: follows the logo (the icon made here, else the business photo); upload; mark. */
export type IconType = "auto" | "upload" | "mark";

export type SiteBrand = {
  logoType: LogoType;
  logo: string | null;
  logoUrl?: string | null;
  iconType: IconType;
  favicon: string | null;
  faviconUrl?: string | null;
  mark: BrandMark;
  /** Show the name beside the logo. */
  showName: boolean;
  /** What the top of the page says; null: the business name. */
  name: string | null;
};

export const MARK_FONTS: { key: MarkFont; label: string }[] = [
  { key: "sans", label: "Bold" },
  { key: "serif", label: "Serif" },
  { key: "rounded", label: "Rounded" },
  { key: "mono", label: "Mono" },
];
export const MARK_SHAPES: { key: MarkShape; label: string }[] = [
  { key: "square", label: "Square" },
  { key: "rounded", label: "Rounded" },
  { key: "squircle", label: "Squircle" },
  { key: "circle", label: "Circle" },
];

/** First letters of the first two words: "Rez Gadgets Limited" → "RG". */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  const out = words.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
  return out || "R";
}

export function defaultMark(name: string): BrandMark {
  return { kind: "text", text: initials(name), icon: "shopping-bag", font: "sans", bg: "solid", color: null, color2: null, fg: null, shape: "rounded", scale: 62 };
}

/** The page's brand settings with everything filled in (pages saved before these existed included). */
export function brandOf(raw: Partial<SiteBrand> | null | undefined, name: string): SiteBrand {
  const b = raw ?? {};
  const logoType: LogoType = b.logoType ?? (b.logo ? "upload" : "shop");
  return {
    logoType,
    logo: b.logo ?? null,
    logoUrl: b.logoUrl ?? null,
    iconType: b.iconType ?? (b.favicon ? "upload" : "auto"),
    favicon: b.favicon ?? null,
    faviconUrl: b.faviconUrl ?? null,
    mark: { ...defaultMark(name), ...(b.mark ?? {}) },
    showName: b.showName ?? true,
    name: b.name?.trim() ? b.name.trim() : null,
  };
}

/** What the top of the page says. */
export const brandName = (brand: SiteBrand, shopName: string) => brand.name ?? shopName;

const FONT_STACK: Record<MarkFont, { family: string; weight: number }> = {
  sans: { family: "var(--font-jakarta, Helvetica), Helvetica, Arial, sans-serif", weight: 800 },
  serif: { family: "var(--font-store-serif, Georgia), Georgia, 'Times New Roman', serif", weight: 400 },
  rounded: { family: "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Varela Round', Arial, sans-serif", weight: 700 },
  mono: { family: "ui-monospace, 'SF Mono', Menlo, Consolas, 'Courier New', monospace", weight: 700 },
};

/** The CSS font for the name beside a made logo, so the two match. */
export const markFontStyle = (font: MarkFont): CSSProperties => ({ fontFamily: FONT_STACK[font].family, fontWeight: FONT_STACK[font].weight });

const HEX = /^#[0-9A-Fa-f]{6}$/;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A colour a bit darker (for the gradient's second colour). */
function darker(hex: string, by = 0.28): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.round(v * (1 - by)));
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** The colours a mark is drawn with. */
export function markColors(mark: BrandMark, accent: string): { bg: string; bg2: string; fg: string } {
  const bg = mark.color && HEX.test(mark.color) ? mark.color : HEX.test(accent) ? accent : "#0B6B45";
  const bg2 = mark.color2 && HEX.test(mark.color2) ? mark.color2 : darker(bg);
  const fallbackFg = mark.bg === "none" ? bg : readable(bg).ink;
  const fg = mark.fg && HEX.test(mark.fg) ? mark.fg : fallbackFg;
  return { bg, bg2, fg };
}

function shapePath(shape: MarkShape): string {
  switch (shape) {
    case "square":
      return `<rect width="100" height="100"/>`;
    case "circle":
      return `<circle cx="50" cy="50" r="50"/>`;
    case "squircle":
      // A smooth "superellipse", like app icons.
      return `<path d="M50 0C88 0 100 12 100 50S88 100 50 100 0 88 0 50 12 0 50 0Z"/>`;
    default:
      return `<rect width="100" height="100" rx="22"/>`;
  }
}

/**
 * The mark as SVG text. id keeps gradient names apart when several are on one page.
 * pageFonts: false for a tab icon (no page fonts there, so the system ones are used).
 */
export function markSvg(mark: BrandMark, accent: string, opts: { id?: string; pageFonts?: boolean; title?: string } = {}): string {
  const { bg, bg2, fg } = markColors(mark, accent);
  const id = (opts.id ?? "m").replace(/[^a-zA-Z0-9_-]/g, "");
  const scale = Math.min(90, Math.max(40, Number(mark.scale) || 62)) / 100;
  const fill = mark.bg === "gradient" ? `url(#g${id})` : bg;
  const defs = mark.bg === "gradient" ? `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>` : "";
  const back = mark.bg === "none" ? "" : `<g fill="${fill}">${shapePath(mark.shape)}</g>`;

  let front = "";
  if (mark.kind === "icon" && BRAND_ICONS[mark.icon]) {
    const s = (100 * scale) / 24;
    front = `<g transform="translate(50 50) scale(${s.toFixed(3)}) translate(-12 -12)" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BRAND_ICONS[mark.icon].svg}</g>`;
  } else {
    const text = Array.from(mark.text.trim() || "R").slice(0, 3).join("");
    const len = Array.from(text).length;
    const size = (len === 1 ? 86 : len === 2 ? 64 : 46) * scale;
    const f = FONT_STACK[mark.font] ?? FONT_STACK.sans;
    const family = opts.pageFonts === false ? f.family.replace(/var\([^)]*\),\s*/g, "") : f.family;
    front = `<text x="50" y="50" dy="0.35em" text-anchor="middle" fill="${fg}" font-size="${size.toFixed(1)}" style="font-family:${esc(family)};font-weight:${f.weight};letter-spacing:${len > 1 ? "-0.02em" : "0"}">${esc(text)}</text>`;
  }
  const title = opts.title ? `<title>${esc(opts.title)}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${opts.title ? ' role="img"' : ' aria-hidden="true"'}>${title}${defs}${back}${front}</svg>`;
}

/** The mark as an image address (for the browser tab). */
export const markDataUrl = (mark: BrandMark, accent: string) => `data:image/svg+xml,${encodeURIComponent(markSvg(mark, accent, { pageFonts: false }))}`;
