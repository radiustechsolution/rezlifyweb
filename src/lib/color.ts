/**
 * Keeps a business's own colour readable, whatever they pick.
 *   ink    the text colour on top of their colour (white, or near-black for light colours)
 *   text   their colour for words on a light page, darkened just enough to read when it's too faint
 *   light  whether their colour is light (the builder shows a short note)
 */

function rgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrast(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

const toHex = (c: [number, number, number]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

export type Readable = { accent: string; ink: string; text: string; light: boolean };

export function readable(accent: string): Readable {
  const c = rgb(accent);
  if (!c) return { accent, ink: "#FFFFFF", text: accent, light: false };
  const lum = luminance(c);
  const white = 1;
  const nearBlack = luminance([17, 17, 17]);
  // Text on top of the colour: white (bold button text reads well down to about 2.3:1, as on
  // most brand oranges), dark only on truly light colours like yellow or mint.
  const ink = contrast(lum, white) >= 2.3 || contrast(lum, white) >= contrast(lum, nearBlack) ? "#FFFFFF" : "#111111";

  // Words in their colour on a white page: darken step by step until it reads (3:1, like large text).
  let t: [number, number, number] = [...c];
  for (let i = 0; i < 20 && contrast(luminance(t), white) < 3; i++) t = [t[0] * 0.88, t[1] * 0.88, t[2] * 0.88];

  return { accent: toHex(c), ink, text: toHex(t), light: ink !== "#FFFFFF" || toHex(t) !== toHex(c) };
}

/** CSS variables for a page in this colour. */
export function accentVars(accent: string): React.CSSProperties {
  const r = readable(accent);
  return { ["--accent-ink" as string]: r.ink, ["--accent-text" as string]: r.text };
}

/** Their colour for words on a dark page: lightened step by step until it reads (4.5:1 on near-black). */
export function onDark(accent: string): string {
  const c = rgb(accent);
  if (!c) return "#FFFFFF";
  const dark = luminance([11, 11, 12]);
  let t: [number, number, number] = [...c];
  for (let i = 0; i < 24 && contrast(luminance(t), dark) < 4.5; i++) t = [t[0] + (255 - t[0]) * 0.14, t[1] + (255 - t[1]) * 0.14, t[2] + (255 - t[2]) * 0.14];
  return toHex(t);
}

/** Too dark to stand out on a near-black page (buttons there use a lighter shade). */
export function tooDarkForDark(accent: string): boolean {
  const c = rgb(accent);
  return c ? contrast(luminance(c), luminance([11, 11, 12])) < 2.2 : false;
}
