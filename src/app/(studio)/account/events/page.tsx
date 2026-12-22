import type { Metadata } from "next";
import { EventsPanel } from "@/components/events/EventsPanel";

export const metadata: Metadata = {
  title: "Events and forms",
  robots: { index: false, follow: false },
};

export default function EventsStudioPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <EventsPanel />
    </div>
  );
}
