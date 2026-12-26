import { naira, timeOf, type EventView, type MyTicket, type TicketStyle, type TicketTone } from "@/lib/events";
import { styleOf, toneOf, type TicketData } from "@/lib/ticket-image";

const lagos = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", ...options }).format(new Date(iso));

type Pictures = { qr: HTMLImageElement | null; logo: HTMLImageElement | null; banner: HTMLImageElement | null };

/** What goes on a ticket, from the event and the person's registration. */
export function ticketData(event: EventView, ticket: MyTicket, pictures: Pictures, style?: TicketStyle, tone?: TicketTone): TicketData {
  const at = event.startsAt;
  return {
    style: style ?? styleOf(event.theme?.ticket),
    tone: tone ?? toneOf(event.theme?.tone),
    title: event.title,
    ticket: ticket.ticket ?? "",
    weekday: at ? lagos(at, { weekday: "long" }) : "",
    date: at ? lagos(at, { day: "numeric", month: "short", year: "numeric" }) : "",
    time: at ? timeOf(at) : "",
    place: event.isOnline ? "Online" : [event.venue, event.city].filter(Boolean).join(", "),
    guest: ticket.name ?? "Guest",
    code: ticket.code,
    paid: ticket.paidNaira ? naira(ticket.paidNaira) : ticket.tableGuest ? "Table guest" : "",
    seat: ticket.seat ?? "",
    ...pictures,
  };
}
