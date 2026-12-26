"use client";

import type { TicketStyle, TicketTone } from "./events";

export type TicketData = {
  style: TicketStyle;
  tone: TicketTone;
  title: string;
  ticket: string;
  weekday: string;
  date: string;
  time: string;
  place: string;
  guest: string;
  code: string;
  paid: string;
  /** "Table 5 · Seat 2", or empty when seats aren't numbered. */
  seat: string;
  qr: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  banner: HTMLImageElement | null;
};

export const TICKET_STYLES: [TicketStyle, string][] = [["aurora", "Aurora"], ["sky", "Sky pass"], ["wrapped", "Wrapped"], ["festival", "Festival"]];
export const TICKET_TONES: [TicketTone, string, string][] = [
  ["sunset", "Sunset", "linear-gradient(135deg,#7b2ff7,#ff5fa2,#ffc371)"],
  ["emerald", "Emerald", "linear-gradient(135deg,#0a7a55,#3fd29b,#d7f76b)"],
  ["ocean", "Ocean", "linear-gradient(135deg,#0b2a8f,#2f7bff,#7ef0ff)"],
  ["fire", "Fire", "linear-gradient(135deg,#3a0a12,#e5383b,#ffb703)"],
  ["night", "Night", "linear-gradient(135deg,#0b0b10,#3b3b52,#8a8aa8)"],
];

export const styleOf = (s: string | null | undefined): TicketStyle => (TICKET_STYLES.some(([id]) => id === s) ? (s as TicketStyle) : "aurora");
export const toneOf = (s: string | null | undefined): TicketTone => (TICKET_TONES.some(([id]) => id === s) ? (s as TicketTone) : "sunset");

/** Every design is this shape. */
export const TICKET_RATIO = "1080 / 1880";

type Palette = {
  aurora: [string, string, string, string, string];
  auroraInk: string;
  sky: [string, string, string];
  wrapped: [string, string, string, string, string];
  stack: [string, string];
  festival: [string, string];
};
const PALETTES: Record<TicketTone, Palette> = {
  sunset: { aurora: ["#9aa6ee", "#6ff3ff", "#a016e8", "#ff3d8b", "#ffd36e"], auroraInk: "#0d0b14", sky: ["#8c1248", "#d63a78", "#ffb1c8"], wrapped: ["#8589d6", "#4a2fae", "#7468dd", "#a3b4ee", "#b9d98c"], stack: ["#9db4f0", "#6fae85"], festival: ["#2b1a4e", "#6b2fb8"] },
  emerald: { aurora: ["#7fd9b4", "#d7f76b", "#0a9a68", "#3fd29b", "#ffe27a"], auroraInk: "#04140e", sky: ["#065a3f", "#0a7a55", "#8fdcbc"], wrapped: ["#2f9d78", "#064c38", "#14805d", "#7fe0b4", "#d7f76b"], stack: ["#8fdcbc", "#d9c65f"], festival: ["#06362a", "#0a7a55"] },
  ocean: { aurora: ["#8fb8ff", "#7ef0ff", "#1f55e8", "#6a8dff", "#d3c2ff"], auroraInk: "#07102a", sky: ["#0b3fd0", "#3f72e8", "#9cbcff"], wrapped: ["#4d86e8", "#10308f", "#2f62d0", "#8fd8ff", "#8ff0d8"], stack: ["#8fc4ff", "#5fc4c4"], festival: ["#0d1b3e", "#2451b8"] },
  fire: { aurora: ["#ff9a6a", "#ffd36e", "#d1132f", "#ff5a3c", "#ffb703"], auroraInk: "#1c0705", sky: ["#8f1a12", "#c9332a", "#ffa98a"], wrapped: ["#e2685a", "#8c1220", "#c8382c", "#ffb27a", "#ffd166"], stack: ["#ffb092", "#d99a3c"], festival: ["#4a0d14", "#b3261e"] },
  night: { aurora: ["#1b1b2c", "#2f6f8f", "#14141c", "#5b3a8a", "#1f6f66"], auroraInk: "#ffffff", sky: ["#0c0d11", "#1b1d25", "#444a5c"], wrapped: ["#3b3d52", "#15161f", "#2a2c3d", "#6d719a", "#2f6b62"], stack: ["#565a78", "#33465a"], festival: ["#111111", "#3b3b52"] },
};

const POSTER = "RzTicketPoster";
const WIDE = "RzTicketWide";
const RANGES: [string, string][] = [
  ["latin", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212"],
  ["latin-ext", "U+0100-02BA, U+02BD-02C5, U+1E00-1E9F, U+2020, U+20A0-20AB, U+20AD-20C0"],
  ["vietnamese", "U+0300-0309, U+0323, U+1EA0-1EF9, U+20AB"],
];
let fonts: Promise<unknown> | null = null;

/** The ticket lettering, fetched once. If it can't be had, the page's own font is used. */
export function loadTicketFonts(): Promise<unknown> {
  fonts ??= Promise.all(
    ([[POSTER, "poster", "400"], [WIDE, "wide", "800"]] as const).flatMap(([family, file, weight]) =>
      RANGES.map(async ([range, unicodeRange]) => {
        const face = new FontFace(family, `url(/fonts/ticket-${file}-${range}.woff2)`, { weight, unicodeRange });
        document.fonts.add(face);
        await face.load().catch(() => undefined);
      }),
    ),
  );
  return fonts;
}

const W = 540;
const H = 940;
const OUTSIDE = "#141416";

/** Draws the whole ticket as one picture, so what is saved is what was seen. */
export function drawTicket(canvas: HTMLCanvasElement, t: TicketData): void {
  const c = canvas.getContext("2d");
  if (!c) return;
  const page = getComputedStyle(document.body).fontFamily || "sans-serif";
  const p = PALETTES[t.tone];
  canvas.width = W * 2;
  canvas.height = H * 2;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.textBaseline = "alphabetic";

  type Kind = "text" | "poster" | "wide";
  const font = (size: number, kind: Kind = "text", weight = 800) => {
    c.font = kind === "poster" ? `400 ${size}px ${POSTER}, ${page}` : kind === "wide" ? `800 ${size}px ${WIDE}, ${page}` : `${weight} ${size}px ${page}`;
  };
  const cut = (text: string, width: number) => {
    if (c.measureText(text).width <= width) return text;
    let fit = text;
    while (fit.length > 1 && c.measureText(`${fit}…`).width > width) fit = fit.slice(0, -1);
    return `${fit.trimEnd()}…`;
  };
  type Look = { kind?: Kind; weight?: number; width?: number; align?: CanvasTextAlign; spacing?: number; alpha?: number };
  const write = (text: string, x: number, y: number, size: number, colour: string, o: Look = {}) => {
    font(size, o.kind, o.weight);
    c.save();
    c.globalAlpha *= o.alpha ?? 1;
    c.fillStyle = colour;
    c.textAlign = o.align ?? "left";
    if (o.spacing) c.letterSpacing = `${o.spacing}px`;
    c.fillText(o.width ? cut(text, o.width) : text, x, y);
    c.restore();
  };
  /** The biggest size at which the words fit the space, in at most `max` lines. */
  const fit = (text: string, width: number, max: number, from: number, to: number, kind: Kind) => {
    const words = text.split(/\s+/).filter(Boolean);
    let size = from;
    for (;;) {
      font(size, kind);
      const lines: string[] = [];
      for (const word of words) {
        const last = lines[lines.length - 1];
        if (last && c.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      if (size <= to || (lines.length <= max && lines.every((l) => c.measureText(l).width <= width))) {
        const kept = lines.slice(0, max);
        if (lines.length > max) kept[max - 1] = `${kept[max - 1]} ${lines[max]}`;
        return { size, lines: kept.map((l) => cut(l, width)) };
      }
      size -= 4;
    }
  };
  /** A title that ends at `bottom`, so short and long names both sit well. */
  const title = (text: string, x: number, top: number, bottom: number, width: number, colour: string, from: number, o: { upper?: boolean; align?: CanvasTextAlign; kind?: Kind; gap?: number; anchor?: "top" | "middle" } = {}) => {
    const kind = o.kind ?? "poster";
    const gap = o.gap ?? 1.06;
    const words = o.upper ? text.toUpperCase() : text;
    let size = from;
    let lines: string[] = [];
    for (;;) {
      ({ size, lines } = fit(words, width, 4, size, 18, kind));
      if (lines.length * size * gap <= bottom - top || size <= 18) break;
      size -= 4;
    }
    const tall = lines.length * size * gap;
    let y = (o.anchor === "middle" ? top + (bottom - top - tall) / 2 : o.anchor === "top" ? top : bottom - tall) + size * 0.94;
    for (const line of lines) {
      write(line, x, y, size, colour, { kind, align: o.align });
      y += size * gap;
    }
  };
  /** An address in up to two lines, shrinking before it is ever cut. */
  const address = (text: string, x: number, y: number, width: number, size: number, colour: string, o: Look = {}) => {
    const { size: at, lines } = fit(text, width, 2, size, 13, "text");
    lines.forEach((l, i) => write(l, x, y + i * at * 1.25, at, colour, o));
  };
  /** The seat, as large as fits. A long one goes on two lines where there is room. */
  const seatLine = (x: number, y: number, width: number, colour: string, size: number, split = true) => {
    font(18);
    const at = t.seat.lastIndexOf(" · ");
    const two = split && at > 0 && c.measureText(t.seat).width > width;
    (two ? [t.seat.slice(0, at), t.seat.slice(at + 3)] : [t.seat]).forEach((text, i) => {
      const fitted = fit(text, width, 1, two ? 17 : size, 12, "text");
      write(fitted.lines[0] ?? "", x, two ? y - 9 + i * 19 : y, fitted.size, colour);
    });
  };
  const box = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r: number | number[] = 0, alpha = 1) => {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
    c.restore();
  };
  const circle = (x: number, y: number, r: number, fill: string | CanvasGradient, glow?: string) => {
    c.save();
    if (glow) {
      c.shadowColor = glow;
      c.shadowBlur = 60;
    }
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };
  /** A soft pool of colour. */
  const glow = (x: number, y: number, rx: number, ry: number, colour: string) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, colour);
    g.addColorStop(1, `${colour}00`);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  const linear = (x0: number, y0: number, x1: number, y1: number, stops: string[]) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  /** Fine speckle, like print. The same every time it is drawn. */
  const grain = (x: number, y: number, w: number, h: number) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 256;
    const tc = tile.getContext("2d");
    if (!tc) return;
    const data = tc.createImageData(256, 256);
    let seed = 7;
    for (let i = 0; i < data.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = seed % 256;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = 255;
    }
    tc.putImageData(data, 0, 0);
    const pattern = c.createPattern(tile, "repeat");
    if (!pattern) return;
    pattern.setTransform(new DOMMatrix().scale(0.5));
    c.save();
    c.globalCompositeOperation = "overlay";
    c.globalAlpha = 0.22;
    c.fillStyle = pattern;
    c.fillRect(x, y, w, h);
    c.restore();
  };
  const dashes = (x0: number, x1: number, y: number, colour: string) => {
    c.save();
    c.strokeStyle = colour;
    c.lineWidth = 3;
    c.setLineDash([9, 7]);
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x1, y);
    c.stroke();
    c.restore();
  };
  const contain = (image: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const k = Math.min(w / image.width, h / image.height);
    c.drawImage(image, x, y + (h - image.height * k) / 2, image.width * k, image.height * k);
  };
  /** The organiser's logo on white, so it reads on any colour. Returns how wide it came out. */
  const logo = (x: number, y: number, h: number) => {
    if (!t.logo) return 0;
    const w = Math.max(h, Math.min(h * 2.6, ((h - 14) * t.logo.width) / t.logo.height + 14));
    box(x, y, w, h, "#ffffff", 12);
    const k = Math.min((w - 14) / t.logo.width, (h - 14) / t.logo.height);
    c.drawImage(t.logo, x + (w - t.logo.width * k) / 2, y + (h - t.logo.height * k) / 2, t.logo.width * k, t.logo.height * k);
    return w;
  };
  const qr = (x: number, y: number, size: number) => {
    if (t.qr) c.drawImage(t.qr, x, y, size, size);
  };
  const half = Math.ceil(t.code.length / 2) + 1;
  const code = [t.code.slice(0, half), t.code.slice(half)];
  const price = t.paid || "Free";
  const caps = (text: string, x: number, y: number, colour: string, o: Look = {}) => write(text.toUpperCase(), x, y, 14, colour, { weight: 700, spacing: 2, alpha: 0.75, ...o });

  box(0, 0, W, H, OUTSIDE);
  c.save();

  if (t.style === "aurora") {
    const [base, a, b, m, d] = p.aurora;
    const ink = p.auroraInk;
    c.beginPath();
    c.roundRect(0, 0, W, H, 34);
    c.clip();
    box(0, 0, W, H, base);
    glow(490, 40, 420, 380, a);
    glow(0, 360, 520, 460, b);
    glow(320, 640, 520, 420, m);
    glow(W, H, 380, 340, d);
    grain(0, 0, W, H);
    for (let x = 70; x < 480; x += 66) {
      circle(x, 0, 22, OUTSIDE);
      circle(x, H, 22, OUTSIDE);
    }
    circle(0, 564, 24, OUTSIDE);
    circle(W, 564, 24, OUTSIDE);
    if (!logo(42, 62, 56)) {
      box(42, 66, 140, 46, ink, 2);
      write("TICKET", 112, 97, 20, base, { kind: "wide", align: "center" });
    }
    write("ADMIT ONE", 498, 82, 15, ink, { weight: 700, align: "right" });
    write(price.toUpperCase(), 498, 102, 15, ink, { weight: 700, align: "right" });
    title(t.title, 42, 146, 560, 456, ink, 132, { upper: true });
    box(42, 578, 456, 3, ink);
    caps("Date", 42, 610, ink);
    write([t.weekday.slice(0, 3), t.date].filter(Boolean).join(" "), 42, 640, 24, ink, { width: 280 });
    caps("Time", 498, 610, ink, { align: "right" });
    write(t.time, 498, 640, 24, ink, { align: "right", width: 160 });
    caps("Guest", 42, 678, ink);
    write(t.guest, 42, 708, 24, ink, { width: 260 });
    caps("Where", 498, 678, ink, { align: "right" });
    address(t.place, 498, 703, 190, 19, ink, { align: "right" });
    box(42, 744, 456, 154, "#ffffff", 18);
    qr(58, 755, 132);
    caps(t.ticket || "Show at the door", 214, t.seat ? 772 : 792, "#0b0f0e", { width: 262 });
    if (t.seat) seatLine(214, 804, 266, "#0b0f0e", 22);
    write(code[0], 214, t.seat ? 843 : 834, 25, "#0b0f0e", { kind: "wide" });
    write(code[1], 214, t.seat ? 875 : 866, 25, "#0b0f0e", { kind: "wide" });
  } else if (t.style === "sky") {
    const [top, mid, low] = p.sky;
    c.beginPath();
    c.roundRect(0, 0, W, H, 34);
    c.clip();
    box(0, 0, W, H, linear(0, 0, 0, H, [top, mid, low]));
    write("Your ticket", W / 2, 56, 26, "#ffffff", { align: "center" });
    c.save();
    c.shadowColor = "#00000055";
    c.shadowBlur = 60;
    c.shadowOffsetY = 30;
    box(32, 88, 476, 820, "#ffffff", 44);
    c.restore();
    c.save();
    c.beginPath();
    c.roundRect(42, 98, 456, 250, 36);
    c.clip();
    if (t.banner) {
      const k = Math.max(456 / t.banner.width, 250 / t.banner.height);
      c.drawImage(t.banner, 42 + (456 - t.banner.width * k) / 2, 98 + (250 - t.banner.height * k) / 2, t.banner.width * k, t.banner.height * k);
    } else {
      box(42, 98, 456, 250, top);
      const bar = (x: number, y: number, w: number, h: number, colours: string[]) => {
        c.save();
        c.translate(x + w / 2, y + h / 2);
        c.rotate(0.24);
        box(-w / 2, -h / 2, w, h, linear(0, -h / 2, 0, h / 2, colours), w / 2);
        c.restore();
      };
      const [, a, b, m, d] = p.wrapped;
      const [, e, f, g] = p.aurora;
      bar(58, 66, 68, 210, [g, m, a]);
      bar(138, 50, 72, 220, [d, m, b]);
      circle(300, 172, 98, linear(300, 74, 330, 270, [e, m, g]));
      bar(398, 82, 60, 196, [b, d, g]);
      bar(466, 108, 70, 214, [e, f, a]);
      circle(150, 306, 30, linear(150, 276, 150, 336, [d, g]));
      bar(212, 292, 128, 48, [m, d]);
      circle(384, 308, 33, linear(384, 275, 384, 341, [e, b]));
    }
    c.restore();
    if (t.logo) logo(56, 112, 52);
    title(t.title, W / 2, 362, 458, 420, "#10131a", 40, { kind: "text", align: "center", gap: 1.15, anchor: "middle" });
    for (const y of [478, 690]) {
      const notch = y === 478 ? mid : low;
      circle(32, y, 20, notch);
      circle(508, y, 20, notch);
      dashes(66, 474, y, "#b9c3d9");
    }
    const grey = "#7b8496";
    caps("Date", 64, 522, grey);
    write(t.date, 64, 552, 24, "#10131a", { width: 250 });
    caps("Time", 476, 522, grey, { align: "right" });
    write(t.time, 476, 552, 24, "#10131a", { align: "right", width: 160 });
    caps("Guest", 64, 594, grey);
    write(t.guest, 64, 624, 24, "#10131a", { width: 270 });
    caps(t.ticket || "Ticket", 476, 594, grey, { align: "right", width: 130 });
    write(price, 476, 624, 24, "#10131a", { align: "right", width: 130 });
    caps("Where", 64, 650, grey);
    write(t.place, 134, 651, 17, "#10131a", { weight: 700, width: 342 });
    qr(70, 730, 144);
    if (t.seat) {
      caps("Seat", 238, 752, grey);
      seatLine(238, 781, 238, "#10131a", 22);
    }
    caps("Code", 238, t.seat ? 822 : 776, grey);
    write(t.code, 238, t.seat ? 854 : 810, 20, "#10131a", { kind: "wide", width: 240 });
    if (!t.seat) write("Show at the door", 238, 844, 15, grey, { weight: 700 });
  } else if (t.style === "wrapped") {
    const [a, b, d, e, f] = p.wrapped;
    const corners = [30, 140, 30, 30];
    c.beginPath();
    c.roundRect(0, 0, W, H, 34);
    c.clip();
    box(0, 0, W, H, "#1b1b1f");
    glow(270, 0, 500, 400, b);
    box(70, 62, 450, 830, p.stack[1], corners, 0.65);
    box(56, 50, 450, 830, p.stack[0], corners);
    c.beginPath();
    c.roundRect(28, 34, 460, 834, corners);
    c.clip();
    box(28, 34, 460, 834, linear(28, 34, 110, 868, [a, b, d]));
    glow(488, 160, 420, 300, e);
    glow(28, 868, 360, 300, f);
    let seed = 11;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      const spread = () => (next() + next() + next() - 1.5) * 170;
      c.save();
      c.globalAlpha = next() * 0.8;
      circle(358 + spread(), 360 + spread(), next() * 1.5, "#ffffff");
      c.restore();
    }
    grain(28, 34, 460, 834);
    box(28, 34, 84, 834, "#ffffff", 0, 0.14);
    const sideways = (text: string, y: number, size: number, o: Look) => {
      c.save();
      c.translate(70, y);
      c.rotate(Math.PI / 2);
      write(text, 0, size * 0.35, size, "#0d0b14", o);
      c.restore();
    };
    sideways(t.title.toUpperCase(), 74, 40, { kind: "poster", width: 420 });
    sideways(`ADMIT ONE · ${price.toUpperCase()}`, 556, 17, { spacing: 3, width: 290 });
    if (t.logo) logo(144, 58, 52);
    title(t.title, 144, 122, 444, 318, "#ffffff", 92);
    box(144, 462, 314, 2, "#ffffff", 0, 0.65);
    const cell = (name: string, value: string, x: number, y: number) => {
      caps(name, x, y, "#ffffff");
      const fitted = fit(value, 144, 1, 38, 20, "poster");
      write(fitted.lines[0] ?? "", x, y + 44, fitted.size, "#ffffff", { kind: "poster" });
    };
    cell("Date", t.date.replace(/ \d{4}$/, ""), 144, 500);
    cell("Time", t.time, 312, 500);
    cell("Guest", t.guest.split(" ")[0], 144, 592);
    cell("Where", t.place.split(",").pop()!.trim(), 312, 592);
    write(t.place, 144, 672, 15, "#ffffff", { weight: 700, width: 316, alpha: 0.85 });
    box(144, 700, 140, 140, "#ffffff", 16);
    qr(154, 710, 120);
    caps("Code", 302, 744, "#ffffff");
    write(code[0], 302, 778, 20, "#ffffff", { kind: "wide", width: 172 });
    write(code[1], 302, 806, 20, "#ffffff", { kind: "wide", width: 172 });
    if (t.seat) seatLine(144, 861, 316, "#ffffff", 20, false);
  } else {
    const [base, lift] = p.festival;
    const cream = "#f4ead2";
    c.beginPath();
    c.roundRect(0, 0, W, H, 26);
    c.clip();
    box(0, 0, W, H, base);
    glow(430, 300, 420, 320, lift);
    grain(0, 0, W, 708);
    circle(16, 16, 62, "#e14fb0", "#e14fb0");
    circle(524, 22, 62, "#f2a71b", "#f2a71b");
    circle(465, 463, 27, "#e23b32", "#e23b32");
    circle(6, 670, 58, "#17d992", "#17d992");
    if (!logo(40, 66, 52)) caps("Your ticket", 40, 102, cream, { spacing: 5, alpha: 1 });
    title(t.title, 40, 136, 420, 420, cream, 136, { upper: true });
    if (t.weekday) {
      font(17);
      box(40, 436, c.measureText(t.weekday.toUpperCase()).width + 28, 32, "#f6c51d", 2);
      write(t.weekday.toUpperCase(), 54, 458, 17, "#8f1a12");
    }
    write(t.date.toUpperCase(), 40, 520, 44, "#ffffff", { width: 400 });
    write(t.time, 40, 556, 22, cream, { weight: 700, alpha: 0.85 });
    address(t.place, 40, 584, 460, 19, cream, { alpha: 0.85 });
    caps("Guest", 100, 642, cream);
    write(t.guest, 100, 676, 28, "#ffffff", { width: 410 });
    box(0, 708, W, H - 708, "#f4f2ee");
    dashes(0, W, 708, base);
    circle(0, 708, 22, OUTSIDE);
    circle(W, 708, 22, OUTSIDE);
    qr(40, 744, 160);
    caps(`${t.ticket || "Admit one"} · ${price}`, 230, t.seat ? 768 : 790, "#17112b", { width: 275 });
    if (t.seat) seatLine(230, 802, 282, "#17112b", 22);
    write(code[0], 230, t.seat ? 843 : 838, 27, "#17112b", { kind: "wide" });
    write(code[1], 230, t.seat ? 878 : 874, 27, "#17112b", { kind: "wide" });
  }
  c.restore();
}
