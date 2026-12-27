import type { Metadata } from "next";
import { EventsFrame } from "@/components/events/EventsFrame";
import { TicketCheck } from "@/components/events/TicketCheck";
import { DOOR_HREF, EVENTS_ORIGIN } from "@/lib/events-host";
import { studioHref } from "@/lib/studio-host";

export const metadata: Metadata = {
  title: "Check a ticket",
  description: "See whether a Rezlify ticket code is genuine, already used or refunded.",
  alternates: { canonical: `${EVENTS_ORIGIN}/check` },
};

const ANSWERS = [
  ["Genuine ticket", "The code is real and nobody has been let in with it yet.", "#0a7a55"],
  ["Already used", "Someone has been let in with this code. It will not get in again.", "#b3261e"],
  ["Refunded", "The money went back, so the ticket no longer gets anyone in.", "#b3261e"],
  ["Event taken down", "Rezlify has stopped the event. Do not pay anyone for the ticket.", "#b3261e"],
] as const;

const BEFORE_PAYING = [
  ["Buy from the event page", "A genuine code can be copied and sent to many people. Only the first one to show it gets in."],
  ["Take a valid ID", "You may be asked for it at the door, especially if the name on the ticket matters."],
  ["Live tickets change", "Some events use a live ticket. A screenshot of it will not get anyone in."],
] as const;

/** A page of its own: the check first, then what the answers mean. */
export default function CheckPage() {
  return (
    <EventsFrame current="check">
      <TicketCheck />

      <section aria-labelledby="answers" className="border-t border-[#e6e8e7] bg-[#f6f6f7]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
          <h2 id="answers" className="m-0 text-2xl font-extrabold tracking-[-0.02em]">What the answer means</h2>
          <ul className="m-0 mt-5 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {ANSWERS.map(([title, text, colour]) => (
              <li key={title} className="rounded-[14px] border border-[#e6e8e7] bg-white p-5">
                <span aria-hidden="true" className="block h-1 w-8 rounded-full" style={{ background: colour }} />
                <h3 className="m-0 mt-3 text-[15px] font-extrabold">{title}</h3>
                <p className="m-0 mt-1 text-sm text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="paying" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <h2 id="paying" className="m-0 text-2xl font-extrabold tracking-[-0.02em]">Before you pay someone for a ticket</h2>
        <ul className="m-0 mt-5 grid list-none gap-6 p-0 md:grid-cols-3">
          {BEFORE_PAYING.map(([title, text]) => (
            <li key={title} className="border-t-2 border-ink pt-3">
              <h3 className="m-0 text-[15px] font-extrabold">{title}</h3>
              <p className="m-0 mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="organisers" className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:pb-16">
        <div className="flex flex-col gap-5 rounded-[20px] bg-[#0b0f0e] p-6 text-white md:flex-row md:items-center md:justify-between md:p-9">
          <div>
            <h2 id="organisers" className="m-0 text-2xl font-extrabold tracking-[-0.02em]">Running an event?</h2>
            <p className="m-0 mt-1 max-w-xl text-sm text-white/75">Sell tickets on Rezlify and scan them at your door. Your door team needs only the link you send them.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href={studioHref("/account/events")} className="flex h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-extrabold text-[#0b0f0e] no-underline">Create an event</a>
            <a href={DOOR_HREF} className="flex h-12 items-center justify-center rounded-full border border-white/40 px-6 text-sm font-extrabold text-white no-underline">Door check-in</a>
          </div>
        </div>
      </section>
    </EventsFrame>
  );
}
