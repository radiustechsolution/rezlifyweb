"use client";

import QRCode from "qrcode";
import { useEffect, useRef } from "react";
import type { EventView, TicketStyle } from "@/lib/events";
import { loadImage } from "@/lib/flyer";
import { drawTicket, TICKET_STYLES } from "@/lib/ticket-image";
import { cn } from "@/lib/utils";
import { ticketData } from "./ticket-data";

const SAMPLE = { code: "AB12CD34EF", name: "Ada Bello", ticket: "Regular", checkedIn: false };

/** The organiser picks how guests' tickets look, seeing each with their own event on it. */
export function TicketStyles({ event, value, onChange }: { event: EventView; value: TicketStyle; onChange: (style: TicketStyle) => void }) {
  const boxes = useRef<Partial<Record<TicketStyle, HTMLCanvasElement | null>>>({});
  const accent = event.theme?.accent ?? "#0a7a55";

  useEffect(() => {
    let live = true;
    void Promise.all([QRCode.toDataURL("https://www.rezlify.com", { width: 320, margin: 1 }).then(loadImage).catch(() => null), document.fonts.ready]).then(([qr]) => {
      if (!live) return;
      for (const [style] of TICKET_STYLES) {
        const canvas = boxes.current[style];
        if (canvas) drawTicket(canvas, ticketData(event, SAMPLE, accent, qr, null, style));
      }
    });
    return () => {
      live = false;
    };
  }, [event, accent]);

  return (
    <div className="grid gap-3 border-t border-line pt-5">
      <h3 className="m-0 text-[13px] font-extrabold">Ticket</h3>
      <div className="grid grid-cols-3 gap-2">
        {TICKET_STYLES.map(([style, name]) => (
          <button key={style} type="button" aria-pressed={value === style} onClick={() => onChange(style)} className={cn("grid content-start gap-1.5 rounded-[12px] border-2 p-1.5", value === style ? "border-brand-500 bg-brand-500/10" : "border-line")}>
            <canvas ref={(el) => { boxes.current[style] = el; }} aria-hidden="true" className="block w-full rounded-[6px] border border-line" />
            <span className="text-[12px] font-bold">{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
