"use client";

import { inkOn, type TicketStyle } from "./events";

export type TicketData = {
  style: TicketStyle;
  accent: string;
  title: string;
  ticket: string;
  day: string;
  month: string;
  date: string;
  time: string;
  place: string;
  guest: string;
  code: string;
  paid: string;
  qr: HTMLImageElement | null;
  logo: HTMLImageElement | null;
};

export const TICKET_STYLES: [TicketStyle, string][] = [["pass", "Pass"], ["badge", "Name badge"], ["date", "Big date"]];

const W = 1080;
const INK = "#0b0f0e";
const SOFT = "#5d6663";
const LINE = "#d9dcdb";

/** Draws the whole ticket as one picture, so what is saved is what was seen. */
export function drawTicket(canvas: HTMLCanvasElement, t: TicketData): void {
  const c = canvas.getContext("2d");
  if (!c) return;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const on = inkOn(t.accent);
  const font = (size: number, weight = 500) => (c.font = `${weight} ${size}px ${family}`);

  /** Breaks words into lines that fit, keeping at most `max` of them. */
  const lines = (text: string, width: number, max: number) => {
    const out: string[] = [];
    let line = "";
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > width) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
    if (out.length > max) {
      out.length = max;
      out[max - 1] += "…";
    }
    return out.map((l) => {
      let fit = l;
      while (fit.length > 2 && c.measureText(fit).width > width) fit = `${fit.slice(0, -2)}…`;
      return fit;
    });
  };
  const write = (text: string, x: number, y: number, size: number, colour: string, o: { weight?: number; width?: number; max?: number; align?: CanvasTextAlign } = {}) => {
    font(size, o.weight ?? 500);
    c.fillStyle = colour;
    c.textAlign = o.align ?? "left";
    let at = y;
    for (const line of lines(text, o.width ?? W - 144, o.max ?? 1)) {
      c.fillText(line, x, at);
      at += size * 1.18;
    }
    return at;
  };
  const block = (x: number, y: number, w: number, h: number, colour: string, r = 0) => {
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const tear = (y: number) => {
    c.strokeStyle = LINE;
    c.lineWidth = 6;
    c.setLineDash([22, 16]);
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(W, y);
    c.stroke();
    c.setLineDash([]);
  };
  /** The logo sits on white, so it can be read on any colour. */
  const logo = (x: number, y: number, size: number) => {
    if (!t.logo) return;
    block(x, y, size, size, "#ffffff", 20);
    const k = Math.min((size - 20) / t.logo.width, (size - 20) / t.logo.height);
    c.drawImage(t.logo, x + (size - t.logo.width * k) / 2, y + (size - t.logo.height * k) / 2, t.logo.width * k, t.logo.height * k);
  };
  const code = (y: number, size: number) => {
    if (t.qr) c.drawImage(t.qr, (W - size) / 2, y, size, size);
    write(t.code.split("").join("\u200a\u200a"), W / 2, y + size + 76, 54, INK, { weight: 800, align: "center" });
    return y + size + 110;
  };
  const kind = t.paid ? `${t.ticket} · ${t.paid}` : t.ticket;

  canvas.width = W;
  canvas.height = t.style === "pass" ? 1620 : 1680;
  const H = canvas.height;
  block(0, 0, W, H, "#ffffff");
  c.textBaseline = "alphabetic";

  if (t.style === "pass") {
    block(0, 0, W, 420, t.accent);
    logo(W - 72 - 150, 60, 150);
    write(kind, 72, 120, 40, on, { weight: 700, width: t.logo ? 740 : 936 });
    write(t.title, 72, 292, 80, on, { weight: 800, width: 936, max: 2 });
    const cells: [string, string][] = [["Date", t.date], ["Time", t.time], ["Venue", t.place], ["Guest", t.guest]].filter((x): x is [string, string] => Boolean(x[1]));
    cells.forEach(([name, value], i) => {
      const x = 72 + (i % 2) * 490;
      const y = 505 + Math.floor(i / 2) * 170;
      write(name, x, y, 34, SOFT, { width: 440 });
      write(value, x, y + 52, 42, INK, { weight: 700, width: 440, max: 2 });
    });
    tear(880);
    code(940, 500);
  } else if (t.style === "badge") {
    block(0, 0, W, 28, t.accent);
    logo(W / 2 - 80, 80, 160);
    let y = write(t.title, W / 2, t.logo ? 320 : 170, 48, SOFT, { align: "center", max: 2, weight: 700 });
    y = write(t.guest, W / 2, y + 90, 108, INK, { align: "center", max: 2, weight: 800 });
    font(40, 700);
    const pill = Math.min(936, c.measureText(kind).width + 80);
    block((W - pill) / 2, y - 40, pill, 80, t.accent, 40);
    write(kind, W / 2, y + 14, 40, on, { align: "center", weight: 700, width: pill - 60 });
    code(820, 500);
    c.fillStyle = LINE;
    c.fillRect(0, 1470, W, 3);
    write([t.date, t.time].filter(Boolean).join(", "), W / 2, 1545, 44, INK, { align: "center", weight: 700 });
    write(t.place, W / 2, 1605, 38, SOFT, { align: "center" });
  } else {
    let x = 72;
    if (t.day) {
      block(72, 72, 260, 260, t.accent, 32);
      write(t.day, 202, 225, 140, on, { align: "center", weight: 800 });
      write(t.month, 202, 295, 52, on, { align: "center", weight: 700 });
      x = 372;
    }
    const y = write(t.title, x, 150, 66, INK, { weight: 800, width: W - x - 72, max: 3 });
    write([t.time, t.place].filter(Boolean).join(" · "), x, y + 4, 36, SOFT, { width: W - x - 72, max: 2 });
    tear(460);
    logo(72, 500, 130);
    code(560, 640);
    block(0, H - 240, W, 240, t.accent);
    write(t.guest, 72, H - 135, 62, on, { weight: 800, width: 936 });
    write(kind, 72, H - 62, 40, on, { weight: 600, width: 936 });
  }
}
