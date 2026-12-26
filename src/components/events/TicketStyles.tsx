"use client";

import QRCode from "qrcode";
import { useEffect, useRef } from "react";
import type { EventView, TicketStyle, TicketTone } from "@/lib/events";
import { loadImage } from "@/lib/flyer";
import { drawTicket, loadTicketFonts, TICKET_STYLES, TICKET_TONES } from "@/lib/ticket-image";
import { cn } from "@/lib/utils";
import { ticketData } from "./ticket-data";

const SAMPLE = { code: "AB12CD34EF", name: "Ada Bello", ticket: "Regular", checkedIn: false };

/** The organiser picks how guests' tickets look and their colour, seeing each with their own event on it. */
export function TicketStyles({ event, value, tone, onChange, onTone }: { event: EventView; value: TicketStyle; tone: TicketTone; onChange: (style: TicketStyle) => void; onTone: (tone: TicketTone) => void }) {
  const boxes = useRef<Partial<Record<TicketStyle, HTMLCanvasElement | null>>>({});

  useEffect(() => {
    let live = true;
    void Promise.all([
      QRCode.toDataURL("https://www.rezlify.com", { width: 320, margin: 1 }).then(loadImage).catch(() => null),
      // Only shown here, never saved from here, so the pictures can come straight from storage.
      event.bannerUrl ? loadImage(event.bannerUrl).catch(() => null) : null,
      event.logoUrl ? loadImage(event.logoUrl).catch(() => null) : null,
      loadTicketFonts(),
      document.fonts.ready,
    ]).then(([qr, banner, logo]) => {
      if (!live) return;
      for (const [style] of TICKET_STYLES) {
        const canvas = boxes.current[style];
        const sample = { ...SAMPLE, seat: event.tickets.some((t) => t.seating) ? "Table 5 · Seat 2" : null };
        if (canvas) drawTicket(canvas, ticketData(event, sample, { qr, banner, logo }, style, tone));
      }
    });
    return () => {
      live = false;
    };
  }, [event, tone]);

  return (
    <div className="grid gap-3 border-t border-line pt-5">
      <h3 className="m-0 text-[13px] font-extrabold">Ticket</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TICKET_STYLES.map(([style, name]) => (
          <button key={style} type="button" aria-pressed={value === style} onClick={() => onChange(style)} className={cn("grid content-start gap-1.5 rounded-[12px] border-2 p-1.5", value === style ? "border-brand-500 bg-brand-500/10" : "border-line")}>
            <canvas ref={(el) => { boxes.current[style] = el; }} aria-hidden="true" className="block w-full rounded-[6px]" />
            <span className="text-[12px] font-bold">{name}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ticket colour">
        <span className="text-[13px] font-semibold text-muted">Colour</span>
        {TICKET_TONES.map(([id, name, look]) => (
          <button key={id} type="button" aria-label={name} title={name} aria-pressed={tone === id} onClick={() => onTone(id)} className={cn("size-9 rounded-full border-2", tone === id ? "border-ink ring-2 ring-brand-500 ring-offset-2" : "border-line")} style={{ background: look }} />
        ))}
      </div>
    </div>
  );
}
