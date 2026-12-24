/** Draws the "I will be attending" flyer on a canvas, in the browser. The guest's photo never leaves their phone. */
import { inkOn, longDate, yearOf, type EventView } from "./events";

export type Shape = "circle" | "square" | "rounded" | "portrait";
/** Places are fractions of the artwork, so they fit it at any size. */
export type FlyerConfig = {
  photo: { x: number; y: number; w: number; shape: Shape };
  name: { x: number; y: number; w: number; h: number; color: string; align: "left" | "center" | "right"; caps?: boolean };
};
export type Flyer = { artUrl: string | null; config: FlyerConfig | null; clean?: boolean };
/** zoom is 1 or more; dx and dy move the picture, from -1 to 1 of the room there is. */
export type Crop = { zoom: number; dx: number; dy: number };

export const DEFAULT_CONFIG: FlyerConfig = {
  photo: { x: 0.3, y: 0.28, w: 0.4, shape: "circle" },
  name: { x: 0.1, y: 0.68, w: 0.8, h: 0.07, color: "#ffffff", align: "center", caps: false },
};

const FONT = () => getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";

export function photoBox(c: FlyerConfig, width: number, height: number) {
  const w = c.photo.w * width;
  return { x: c.photo.x * width, y: c.photo.y * height, w, h: c.photo.shape === "portrait" ? w * 1.25 : w };
}

type Box = { x: number; y: number; w: number; h: number };

function outline(ctx: CanvasRenderingContext2D, b: Box, shape: Shape) {
  ctx.beginPath();
  if (shape === "circle") ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2);
  else if (shape === "square") ctx.rect(b.x, b.y, b.w, b.h);
  else ctx.roundRect(b.x, b.y, b.w, b.h, b.w * 0.14);
}

function drawPhoto(ctx: CanvasRenderingContext2D, photo: HTMLImageElement | null, crop: Crop, b: Box, shape: Shape) {
  ctx.save();
  outline(ctx, b, shape);
  ctx.clip();
  if (photo) {
    const scale = Math.max(b.w / photo.naturalWidth, b.h / photo.naturalHeight) * crop.zoom;
    const w = photo.naturalWidth * scale;
    const h = photo.naturalHeight * scale;
    ctx.drawImage(photo, b.x + (b.w - w) / 2 + (crop.dx * (w - b.w)) / 2, b.y + (b.h - h) / 2 + (crop.dy * (h - b.h)) / 2, w, h);
  } else {
    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "#5c6360";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${b.w * 0.09}px ${FONT()}`;
    ctx.fillText("Your photo", b.x + b.w / 2, b.y + b.h / 2);
  }
  ctx.restore();
}

/** One line that always fits: long names get smaller. */
function fitText(ctx: CanvasRenderingContext2D, text: string, b: Box, color: string, align: CanvasTextAlign, weight = 800) {
  let size = b.h * 0.8;
  ctx.font = `${weight} ${size}px ${FONT()}`;
  const wide = ctx.measureText(text).width;
  if (wide > b.w) size *= b.w / wide;
  ctx.font = `${weight} ${size}px ${FONT()}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, align === "left" ? b.x : align === "right" ? b.x + b.w : b.x + b.w / 2, b.y + b.h / 2);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

function mark(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const size = width * 0.02;
  ctx.font = `700 ${size}px ${FONT()}`;
  const text = "Made with Rezlify";
  const w = ctx.measureText(text).width + size * 1.6;
  const b = { x: width - w - size, y: height - size * 3, w, h: size * 2 };
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, size);
  ctx.fill();
  ctx.fillStyle = "#0b0f0e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, b.x + b.w / 2, b.y + b.h / 2);
}

export type DrawInput = {
  event: EventView;
  art: HTMLImageElement | null;
  config: FlyerConfig;
  photo: HTMLImageElement | null;
  crop: Crop;
  name: string;
};

export function drawFlyer(canvas: HTMLCanvasElement, { event, art, config, photo, crop, name }: DrawInput) {
  const width = art ? art.naturalWidth : 1080;
  const height = art ? art.naturalHeight : 1350;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  const shown = name.trim() || "Your name";

  if (art) {
    ctx.drawImage(art, 0, 0, width, height);
    drawPhoto(ctx, photo, crop, photoBox(config, width, height), config.photo.shape);
    const n = config.name;
    fitText(ctx, n.caps ? shown.toUpperCase() : shown, { x: n.x * width, y: n.y * height, w: n.w * width, h: n.h * height }, n.color, n.align);
  } else {
    // The ready-made flyer, in the event's colour.
    const accent = /^#[0-9a-fA-F]{6}$/.test(event.theme?.accent ?? "") ? event.theme!.accent! : "#0a7a55";
    const ink = inkOn(accent);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = `800 148px ${FONT()}`;
    ctx.fillText("I’ll be", 84, 206);
    ctx.fillText("there.", 84, 344);
    drawPhoto(ctx, photo, crop, { x: 280, y: 420, w: 520, h: 520 }, "rounded");
    fitText(ctx, shown, { x: 84, y: 975, w: 912, h: 96 }, ink, "center");
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = `800 46px ${FONT()}`;
    const lines = wrap(ctx, event.title, 912).slice(0, 2);
    lines.forEach((line, i) => ctx.fillText(line, width / 2, 1140 + i * 56, 912));
    const facts = [event.startsAt ? `${longDate(event.startsAt)} ${yearOf(event.startsAt)}` : "", event.venue, event.city].filter(Boolean).join(" · ");
    ctx.font = `600 30px ${FONT()}`;
    ctx.fillText(facts, width / 2, 1150 + lines.length * 56, 912);
  }
  // The organiser may have paid to leave our name off.
  if (!event.flyer?.clean) mark(ctx, width, height);
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That picture could not be opened. Try a JPG or PNG."));
    image.src = src;
  });
}
