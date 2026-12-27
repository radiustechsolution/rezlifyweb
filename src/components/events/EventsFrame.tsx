import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { CHECK_HREF, DOOR_HREF, HOME_HREF } from "@/lib/events-host";
import { studioHref } from "@/lib/studio-host";

const LINKS = [
  { key: "check", href: CHECK_HREF, label: "Check a ticket" },
  { key: "door", href: DOOR_HREF, label: "Door check-in" },
] as const;

export type EventsPage = (typeof LINKS)[number]["key"];

/**
 * The top bar of events.rezlify.com. While the door is scanning, `newTab` keeps a link from closing the scanner:
 * it opens beside it.
 */
export function EventsNav({ current, newTab = false }: { current: EventsPage; newTab?: boolean }) {
  const away = newTab ? { target: "_blank", rel: "noopener" } : {};
  // Following the door's own link would drop the team link after the #, so while scanning it goes nowhere.
  const link = (l: (typeof LINKS)[number]) => (l.key === current ? { "aria-current": "page" as const, href: newTab ? undefined : l.href } : { href: l.href, ...away });
  const create = studioHref("/account/events");
  return (
    <header className="sticky top-0 z-30 border-b border-[#e6e8e7] bg-white text-ink">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <a href={HOME_HREF} {...away} aria-label="Rezlify home" className="flex items-center gap-2.5 no-underline">
          <Logo />
          <span className="border-l border-[#d8dbd9] pl-2.5 text-[15px] font-bold text-muted">Events</span>
        </a>
        <nav aria-label="Events" className="ml-6 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a key={l.key} {...link(l)} className={`rounded-full px-4 py-2 text-sm font-bold no-underline ${l.key === current ? "bg-[#eef0ef] text-ink" : "text-muted hover:text-ink"}`}>{l.label}</a>
          ))}
        </nav>
        {!newTab && <a href={create} className="ml-auto hidden h-10 items-center rounded-full bg-brand-500 px-5 text-sm font-extrabold text-white no-underline hover:bg-brand-600 md:inline-flex">Create an event</a>}
        <details className="group ml-auto md:hidden">
          <summary aria-label="Menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-[10px] border border-[#d8dbd9] [&::-webkit-details-marker]:hidden">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
              <path className="hidden group-open:block" d="M6 6l12 12M18 6 6 18" />
            </svg>
          </summary>
          <nav aria-label="Events menu" className="absolute inset-x-0 top-16 grid gap-1 border-b border-[#e6e8e7] bg-white px-4 py-3">
            {LINKS.map((l) => (
              <a key={l.key} {...link(l)} className={`rounded-[10px] px-3 py-3 text-[15px] font-bold text-ink no-underline ${l.key === current ? "bg-[#eef0ef]" : ""}`}>{l.label}</a>
            ))}
            {!newTab && <a href={create} className="mt-1 flex h-12 items-center justify-center rounded-full bg-brand-500 text-[15px] font-extrabold text-white no-underline">Create an event</a>}
          </nav>
        </details>
      </div>
    </header>
  );
}

function EventsFooter() {
  const to = (path: string) => `${HOME_HREF === "/" ? "" : HOME_HREF}${path}`;
  return (
    <footer className="border-t border-[#e6e8e7] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-[13px] text-muted sm:px-6">
        <p className="m-0">© {new Date().getFullYear()} Rezlify</p>
        <nav aria-label="Rezlify" className="flex flex-wrap gap-x-5 gap-y-2">
          {([["Rezlify.com", HOME_HREF], ["Help", to("/help")], ["Privacy", to("/privacy")], ["Terms", to("/terms")]] as const).map(([label, href]) => (
            <a key={label} href={href} className="text-muted no-underline hover:text-ink">{label}</a>
          ))}
        </nav>
      </div>
    </footer>
  );
}

/** A whole page of events.rezlify.com: the bar, what is on it, and the foot. */
export function EventsFrame({ current, children }: { current: EventsPage; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink">
      <EventsNav current={current} />
      <main className="flex-1">{children}</main>
      <EventsFooter />
    </div>
  );
}
