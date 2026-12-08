/** Draws a simple logo (an icon in a shape, with the business name) onto a canvas. All in the browser, nothing to download. */

export type LogoShape = "circle" | "rounded" | "square" | "none";
export type LogoLayout = "side" | "stacked" | "icon";

export type LogoSpec = {
  icon: string;
  shape: LogoShape;
  shapeColor: string;
  iconColor: string;
  layout: LogoLayout;
  text: string;
  font: string;
  textColor: string;
};

/** Line icons on a 24 by 24 grid. Each is a list of SVG path strings. */
export const LOGO_ICONS: { key: string; label: string; paths: string[] }[] = [
  { key: "chef", label: "Kitchen", paths: ["M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z", "M6 17h12"] },
  { key: "utensils", label: "Food", paths: ["M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2", "M7 2v20", "M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"] },
  { key: "coffee", label: "Coffee", paths: ["M10 2v2M14 2v2M6 2v2", "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"] },
  { key: "bag", label: "Shop", paths: ["M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z", "M3 6h18", "M16 10a4 4 0 0 1-8 0"] },
  { key: "gift", label: "Gifts", paths: ["M20 12v10H4V12", "M2 7h20v5H2z", "M12 22V7", "M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z", "M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"] },
  { key: "scissors", label: "Salon", paths: ["M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z", "M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z", "M20 4 8.12 15.88", "M14.47 14.48 20 20", "M8.12 8.12 12 12"] },
  { key: "sparkle", label: "Beauty", paths: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z", "M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"] },
  { key: "cross", label: "Church", paths: ["M12 2v20", "M5 8h14"] },
  { key: "heart", label: "Heart", paths: ["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"] },
  { key: "star", label: "Star", paths: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"] },
  { key: "leaf", label: "Natural", paths: ["M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z", "M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"] },
  { key: "flame", label: "Flame", paths: ["M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"] },
  { key: "home", label: "Home", paths: ["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"] },
  { key: "building", label: "Office", paths: ["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z", "M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2", "M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2", "M10 6h4M10 10h4M10 14h4M10 18h4"] },
  { key: "wrench", label: "Repairs", paths: ["M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"] },
  { key: "bolt", label: "Power", paths: ["M13 2L3 14h9l-1 8 10-12h-9l1-8z"] },
  { key: "car", label: "Cars", paths: ["M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2", "M7 17h8", "M9 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z", "M19 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"] },
  { key: "camera", label: "Photos", paths: ["M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z", "M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"] },
  { key: "music", label: "Music", paths: ["M9 18V5l12-2v13", "M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z", "M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"] },
  { key: "book", label: "Books", paths: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"] },
  { key: "shield", label: "Trust", paths: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"] },
];

export const LOGO_FONTS: { key: string; label: string; css: (px: number) => string }[] = [
  { key: "modern", label: "Modern", css: (px) => `800 ${px}px ${modernFamily()}` },
  { key: "classic", label: "Classic", css: (px) => `700 ${px}px Georgia, "Times New Roman", serif` },
  { key: "friendly", label: "Friendly", css: (px) => `700 ${px}px "Trebuchet MS", "Segoe UI", sans-serif` },
  { key: "bold", label: "Bold", css: (px) => `900 ${px}px Impact, "Arial Black", sans-serif` },
  { key: "type", label: "Typewriter", css: (px) => `700 ${px}px "Courier New", monospace` },
];

export const LOGO_SHAPES: { key: LogoShape; label: string }[] = [
  { key: "circle", label: "Circle" },
  { key: "rounded", label: "Rounded" },
  { key: "square", label: "Square" },
  { key: "none", label: "None" },
];

export const LOGO_PALETTES: { label: string; shape: string; icon: string; text: string }[] = [
  { label: "Forest", shape: "#054F31", icon: "#FFFFFF", text: "#054F31" },
  { label: "Night", shape: "#111827", icon: "#F5B52E", text: "#111827" },
  { label: "Ember", shape: "#C2410C", icon: "#FFFFFF", text: "#C2410C" },
  { label: "Ocean", shape: "#1D4ED8", icon: "#FFFFFF", text: "#1D4ED8" },
  { label: "Rose", shape: "#BE185D", icon: "#FFFFFF", text: "#BE185D" },
  { label: "Gold", shape: "#F5B52E", icon: "#1C1917", text: "#1C1917" },
];

export const DEFAULT_LOGO: LogoSpec = {
  icon: "chef",
  shape: "circle",
  shapeColor: LOGO_PALETTES[0].shape,
  iconColor: LOGO_PALETTES[0].icon,
  layout: "side",
  text: "",
  font: "modern",
  textColor: LOGO_PALETTES[0].text,
};

/** The page's own font, so "Modern" matches the builder. Falls back to the system font. */
function modernFamily(): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta").trim();
    return v ? `${v}, system-ui, sans-serif` : "system-ui, sans-serif";
  } catch {
    return "system-ui, sans-serif";
  }
}

const BOX = 220; // the icon's square, in canvas pixels
const PAD = 24;

/** Draws the logo, sizing the canvas to fit it. */
export function drawLogo(canvas: HTMLCanvasElement, spec: LogoSpec): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const font = LOGO_FONTS.find((f) => f.key === spec.font) ?? LOGO_FONTS[0];
  const text = spec.text.trim();
  const showText = spec.layout !== "icon" && text.length > 0;
  const textPx = spec.layout === "stacked" ? 84 : 104;

  ctx.font = font.css(textPx);
  const textW = showText ? Math.ceil(ctx.measureText(text).width) : 0;

  let w: number;
  let h: number;
  if (!showText) {
    w = BOX + PAD * 2;
    h = BOX + PAD * 2;
  } else if (spec.layout === "stacked") {
    w = Math.max(BOX, textW) + PAD * 2;
    h = BOX + 20 + textPx * 1.2 + PAD * 2;
  } else {
    w = BOX + 32 + textW + PAD * 2;
    h = BOX + PAD * 2;
  }
  canvas.width = w;
  canvas.height = h;

  ctx.clearRect(0, 0, w, h);
  const boxX = spec.layout === "stacked" && showText ? (w - BOX) / 2 : PAD;
  drawMark(ctx, spec, boxX, PAD);

  if (showText) {
    ctx.font = font.css(textPx);
    ctx.fillStyle = spec.textColor;
    ctx.textBaseline = "middle";
    if (spec.layout === "stacked") {
      ctx.textAlign = "center";
      ctx.fillText(text, w / 2, PAD + BOX + 20 + (textPx * 1.2) / 2);
    } else {
      ctx.textAlign = "left";
      ctx.fillText(text, PAD + BOX + 32, PAD + BOX / 2 + textPx * 0.04);
    }
  }
}

function drawMark(ctx: CanvasRenderingContext2D, spec: LogoSpec, x: number, y: number) {
  const icon = LOGO_ICONS.find((i) => i.key === spec.icon) ?? LOGO_ICONS[0];
  ctx.save();
  ctx.translate(x, y);
  if (spec.shape !== "none") {
    ctx.fillStyle = spec.shapeColor;
    ctx.beginPath();
    if (spec.shape === "circle") ctx.arc(BOX / 2, BOX / 2, BOX / 2, 0, Math.PI * 2);
    else ctx.roundRect(0, 0, BOX, BOX, spec.shape === "rounded" ? BOX * 0.26 : 0);
    ctx.fill();
  }
  const frac = spec.shape === "none" ? 0.92 : 0.54;
  const scale = (BOX * frac) / 24;
  ctx.translate(BOX / 2 - 12 * scale, BOX / 2 - 12 * scale);
  ctx.scale(scale, scale);
  ctx.lineWidth = spec.shape === "none" ? 1.9 : 1.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = spec.shape === "none" ? spec.shapeColor : spec.iconColor;
  for (const d of icon.paths) ctx.stroke(new Path2D(d));
  ctx.restore();
}

/** The finished logo as a PNG file ready to upload. */
export function logoFile(canvas: HTMLCanvasElement): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], "logo.png", { type: "image/png" })) : reject(new Error("The logo could not be made."))), "image/png");
  });
}
