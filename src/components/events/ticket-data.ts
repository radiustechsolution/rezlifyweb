import { dayNumber, longDate, monthShort, naira, timeOf, type EventView, type MyTicket, type TicketStyle } from "@/lib/events";
import type { TicketData } from "@/lib/ticket-image";

/** What goes on a ticket, from the event and the person's registration. */
export function ticketData(event: EventView, ticket: MyTicket, accent: string, qr: HTMLImageElement | null, logo: HTMLImageElement | null, style?: TicketStyle): TicketData {
  const at = event.startsAt;
  return {
    style: style ?? event.theme?.ticket ?? "pass",
    accent,
    title: event.title,
    ticket: ticket.ticket ?? "Ticket",
    day: at ? dayNumber(at) : "",
    month: at ? monthShort(at) : "",
    date: at ? longDate(at) : "",
    time: at ? timeOf(at) : "",
    place: event.isOnline ? "Online" : [event.venue, event.city].filter(Boolean).join(", "),
    guest: ticket.name ?? "Guest",
    code: ticket.code,
    paid: ticket.paidNaira ? naira(ticket.paidNaira) : "",
    qr,
    logo,
  };
}
