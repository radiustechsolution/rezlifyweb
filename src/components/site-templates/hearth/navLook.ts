import type { CSSProperties } from "react";
import type { SiteNav } from "@/lib/server/sites";

/** Whether dark or white words read better on this colour. */
export function readableOn(hex: string): "#111111" | "#ffffff" {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return l > 0.4 ? "#111111" : "#ffffff";
}

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * What the owner chose for the look of the menu bar, as a class, some marks the stylesheet reads and a few colour variables.
 * Anything not chosen is left out, so the design's own look stays.
 */
export function navLook(nav?: SiteNav | null): { className: string; attrs: Record<string, string>; style: CSSProperties } {
  const attrs: Record<string, string> = {};
  const vars: Record<string, string> = {};
  const classes: string[] = [];
  if (!nav) return { className: "", attrs, style: {} };

  const tint = nav.bg === "tint" ? (nav.tint && HEX.test(nav.tint) ? nav.tint : "#111111") : null;
  const strength = Math.min(100, Math.max(10, nav.strength ?? 100));
  if (nav.bg === "clear") attrs["data-bg"] = "clear";
  if (tint) {
    attrs["data-bg"] = "tint";
    vars["--nv-bg"] = rgba(tint, strength / 100);
    if (nav.blur) attrs["data-blur"] = "1";
  }

  // Words: the owner's colour, else (on a tint that is mostly solid) whichever reads on it, else the design's own.
  const ink = nav.ink && HEX.test(nav.ink) ? nav.ink : tint && strength >= 50 ? readableOn(tint) : null;
  if (ink) { vars["--nv-ink"] = ink; classes.push("hr-ink"); }
  if (nav.btn && HEX.test(nav.btn)) { vars["--nv-btn"] = nav.btn; vars["--nv-btnt"] = readableOn(nav.btn); classes.push("hr-btnc"); }

  if (nav.height) attrs["data-h"] = nav.height;
  if (nav.size) attrs["data-size"] = nav.size;
  if (nav.caps) attrs["data-caps"] = nav.caps;
  if (nav.edge) attrs["data-edge"] = nav.edge;
  if (nav.sticky) attrs["data-sticky"] = "1";
  if (nav.wide) attrs["data-wide"] = "1";

  return { className: classes.join(" "), attrs, style: vars as CSSProperties };
}
