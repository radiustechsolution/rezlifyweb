import type { Metadata } from "next";
import { Logo } from "@/components/brand/Logo";
import { TicketCheck } from "@/components/events/TicketCheck";
import { EVENTS_ORIGIN, HOME_HREF } from "@/lib/events-host";

export const metadata: Metadata = {
  title: "Check a ticket",
  description: "See whether a Rezlify ticket code is genuine, already used or refunded.",
  alternates: { canonical: `${EVENTS_ORIGIN}/check` },
};

/** A page of its own: no marketplace header or menu, just the check. */
export default function CheckPage() {
  return (
    <main className="min-h-dvh">
      <header className="flex justify-center pt-8">
        <a href={HOME_HREF} className="no-underline"><Logo /></a>
      </header>
      <TicketCheck />
    </main>
  );
}
