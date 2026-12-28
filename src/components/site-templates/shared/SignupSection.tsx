"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { RegisterForm, TicketView, WhereNext } from "@/components/events/PublicEvent";
import type { Paint } from "@/components/events/EventDesigns";
import { camelKeys } from "@/lib/camel";
import { dayNumber, longDate, monthShort, naira, timeOf, type After, type EventView, type MyTicket } from "@/lib/events";
import { safeUrl } from "../anchor/helpers";
import { Ticking } from "./FreshClient";
import type { PublishedSection, PublishedSite } from "@/lib/server/sites";
import { cn } from "@/lib/utils";
import "./signup.css";

/**
 * Events and forms from the owner's account, shown on their website. Registering and filling happen on the website
 * itself, with the same steps and payment as the event's own page. It takes the website's colours and lettering.
 */

/** The website's own colours, in the shape the registration form asks for. */
function paintOf(site: PublishedSite): Paint {
  return {
    accent: "var(--an-btn)",
    onAccent: "var(--an-btnt)",
    dark: site.mode === "dark",
    page: "var(--an-bg)",
    card: "var(--an-card)",
    ink: "var(--an-tx)",
    soft: "var(--an-mu)",
    line: "var(--an-line)",
    radius: site.templateKey === "orbit" ? 10 : 18,
    header: false,
  };
}

/** The slugs the owner picked: a list for events, one for a form. */
function picked(content: Record<string, unknown>): string[] {
  return Array.isArray(content.slugs) ? content.slugs.filter((s): s is string => typeof s === "string") : [];
}

/** The picked events, or with `site` every upcoming event of the website's owner. */
function useCards(slugs: string[], site: string | null): EventView[] | null {
  const key = site ? `site=${encodeURIComponent(site)}` : slugs.length ? `slugs=${slugs.join(",")}` : "";
  const [found, setFound] = useState<{ key: string; cards: EventView[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetch(`/api/signup-cards?${key}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => live && setFound({ key, cards: r ? camelKeys<EventView[]>(r.data) : [] }))
      .catch(() => live && setFound({ key, cards: [] }));
    return () => {
      live = false;
    };
  }, [key]);
  if (!key) return [];
  return found?.key === key ? found.cards : null;
}

/** Whether this page is being looked at inside the builder's preview. */
function useInBuilder(): boolean {
  const [inside, setInside] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setInside(window.self !== window.top), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return inside;
}

const words = (c: Record<string, unknown>, key: string, fallback = ""): string => (typeof c[key] === "string" ? (c[key] as string).trim() : fallback);

function price(e: EventView): string {
  if (e.seatsLeft === 0 || (e.tickets.length > 0 && e.tickets.every((t) => t.soldOut))) return "Sold out";
  const open = e.tickets.filter((t) => !t.soldOut).map((t) => t.priceNaira);
  const paid = open.filter((n) => n > 0);
  if (paid.length === 0) return "Free";
  return new Set(open).size > 1 ? `From ${naira(Math.min(...paid))}` : naira(paid[0]);
}

const place = (e: EventView): string => (e.isOnline ? "Online" : [e.venue, e.city].filter(Boolean).join(", "));
const when = (e: EventView): string => (e.startsAt ? `${longDate(e.startsAt)} · ${timeOf(e.startsAt)}` : "");

export function SignupSection({ section, site }: { section: PublishedSection; site: PublishedSite }) {
  const c = section.content;
  const isForm = section.type === "form";
  const look = section.variant;
  const chosen = picked(c);
  const all = !isForm && c.source === "all";
  const cards = useCards(isForm ? chosen.slice(0, 1) : chosen, all ? site.name : null);
  const inBuilder = useInBuilder();
  const [open, setOpen] = useState<EventView | null>(null);
  const box = useRef<HTMLElement>(null);
  const p = paintOf(site);
  const list = (cards ?? []).filter((e) => (isForm ? e.kind === "form" : e.kind === "event"));
  const wrap = site.templateKey === "orbit" ? "or-w" : "an-wrap";
  const design = { "--su-btn": site.templateKey === "orbit" ? "6px" : "999px", "--su-card": site.templateKey === "orbit" ? "10px" : "16px" } as CSSProperties;

  // Nothing to show: the website leaves no gap. In the builder, say what to do.
  if (list.length === 0) {
    return (
      <section ref={box} data-rz-section={section.id} style={design} className={cn("su", !inBuilder && "su-gone")}>
        {inBuilder && cards !== null && (
          <div className={wrap}>
            <p className="su-empty">{isForm ? "Pick a form for this part in the builder. Visitors see nothing until you do." : all ? "You have no upcoming event that is open. Create one in Studio and it appears here." : "Pick an event for this part in the builder. Past events drop off by themselves."}</p>
          </div>
        )}
      </section>
    );
  }

  const own = words(c, "buttonLabel");
  const label = own || (isForm ? "Fill the form" : "Register");
  // "Register" is what a new section says; on a paid event it reads better as buying a ticket.
  const labelFor = (e: EventView) => (e.kind === "event" && (!own || own === "Register") && e.tickets.some((t) => t.priceNaira > 0) ? "Get ticket" : label);
  const button = (e: EventView, outline = false) => {
    const full = e.closedReason !== null && e.closedReason !== undefined;
    return (
      <button type="button" className={cn("su-btn", outline && "su-btn-line")} disabled={full} onClick={() => setOpen(e)}>
        {full ? (e.kind === "form" ? "Closed" : "Sold out") : labelFor(e)}
      </button>
    );
  };
  const heading = (title: string, intro = "") =>
    (title || intro) && (
      <div className="su-head">
        {title && <h2 className="an-big su-h2">{title}</h2>}
        {intro && <p className="su-mu">{intro}</p>}
      </div>
    );
  const picture = (e: EventView, className: string) => {
    const url = e.bannerUrl || null;
    return url ? (
      <div className={cn("su-pic", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" loading="lazy" />
      </div>
    ) : (
      <div className={cn("su-pic su-nopic", className)} aria-hidden="true">
        {e.startsAt && (
          <>
            <strong>{dayNumber(e.startsAt)}</strong>
            <span>{monthShort(e.startsAt)}</span>
          </>
        )}
      </div>
    );
  };

  let body: ReactNode;
  if (isForm) {
    const form = list[0];
    const title = words(c, "title") || form.title;
    const intro = words(c, "intro");
    if (look === "photo") {
      const photo = safeUrl(c.photo) ?? (form.bannerUrl || null);
      body = (
        <div className={wrap}>
          <div className="su-band">
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" loading="lazy" />
            )}
            <div className="su-band-in">
              <h2 className="an-big su-h2">{title}</h2>
              {intro && <p>{intro}</p>}
              {button(form)}
            </div>
          </div>
        </div>
      );
    } else if (look === "centred") {
      body = (
        <div className={cn(wrap, "su-mid")}>
          {heading(title, intro)}
          <div className="su-form">
            <Flow key={form.slug} event={form} p={p} />
          </div>
        </div>
      );
    } else if (look === "bar") {
      body = (
        <div className={wrap}>
          <div className="su-bar">
            <span className="su-ico" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4a3 3 0 016 0M9 11h6M9 15h4" /></svg></span>
            <div className="su-bar-words">
              <h2 className="an-big su-bar-title">{title}</h2>
              {intro && <p className="su-mu">{intro}</p>}
            </div>
            {button(form)}
          </div>
        </div>
      );
    } else {
      body = (
        <div className={cn(wrap, "su-two")}>
          {heading(title, intro)}
          <div className="su-form">
            <Flow key={form.slug} event={form} p={p} />
          </div>
        </div>
      );
    }
  } else if (look === "big") {
    const e = list[0];
    body = (
      <div className={cn(wrap, "su-big")}>
        {picture(e, "su-big-pic")}
        <div className="su-big-words">
          {when(e) && <p className="su-when">{when(e)}</p>}
          <h2 className="an-big su-h2">{e.title}</h2>
          {e.subtitle && <p className="su-mu">{e.subtitle}</p>}
          <dl className="su-facts">
            {place(e) && (
              <div>
                <dt>Where</dt>
                <dd>{place(e)}</dd>
              </div>
            )}
            <div>
              <dt>Ticket</dt>
              <dd>{price(e)}</dd>
            </div>
          </dl>
          {button(e)}
        </div>
      </div>
    );
  } else if (look === "countdown") {
    // The one that comes first. When it is over it drops off, and the next one takes its place.
    const e = [...list].sort((a, b) => (a.startsAt ?? "9").localeCompare(b.startsAt ?? "9"))[0];
    body = (
      <div className={wrap}>
        <div className={cn("su-next", !(e.bannerUrl || e.startsAt) && "su-plain")}>
          {(e.bannerUrl || e.startsAt) && picture(e, "su-next-pic")}
          <div className="su-next-words">
            {when(e) && <p className="su-when">{when(e)}</p>}
            <h2 className="an-big su-h2">{e.title}</h2>
            {place(e) && <p className="su-mu">{place(e)}</p>}
            {e.startsAt && <Ticking to={e.startsAt} />}
            <div className="su-next-foot">
              {button(e)}
              <span className="su-price">{price(e)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  } else if (look === "stacked") {
    body = (
      <div className={wrap}>
        {heading(words(c, "title"), words(c, "intro"))}
        <div className="su-stack">
          {list.map((e) => (
            <article key={e.slug} className="su-row">
              {picture(e, "su-row-pic")}
              <div className="su-row-words">
                {when(e) && <p className="su-when">{when(e)}</p>}
                <h3>{e.title}</h3>
                {place(e) && <p className="su-mu">{place(e)}</p>}
              </div>
              <div className="su-row-end">
                <span className="su-price">{price(e)}</span>
                {button(e)}
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  } else if (look === "slide") {
    body = <Slider wrap={wrap} head={heading(words(c, "title"), words(c, "intro"))}>
      {list.map((e) => (
        <article key={e.slug} className={cn("su-slide", !e.bannerUrl && "su-slide-plain")}>
          {e.bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.bannerUrl} alt="" loading="lazy" />
          )}
          <div className="su-slide-words">
            {when(e) && <p>{when(e)}</p>}
            <h3>{e.title}</h3>
            {place(e) && <p>{place(e)}</p>}
            <div className="su-card-foot">
              <span className="su-price">{price(e)}</span>
              {button(e)}
            </div>
          </div>
        </article>
      ))}
    </Slider>;
  } else if (look === "list") {
    body = (
      <div className={wrap}>
        {heading(words(c, "title"), words(c, "intro"))}
        <ul className="su-rows">
          {list.map((e) => (
            <li key={e.slug}>
              <div className="su-day">
                {e.startsAt && (
                  <>
                    <strong>{dayNumber(e.startsAt)}</strong>
                    <span>{monthShort(e.startsAt)}</span>
                  </>
                )}
              </div>
              <div className="su-what">
                <h3>{e.title}</h3>
                <p className="su-mu">{[e.startsAt ? timeOf(e.startsAt) : "", place(e)].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="su-price">{price(e)}</div>
              {button(e, true)}
            </li>
          ))}
        </ul>
      </div>
    );
  } else {
    body = (
      <div className={wrap}>
        {heading(words(c, "title"), words(c, "intro"))}
        <div className="su-cards">
          {list.map((e) => (
            <article key={e.slug} className="su-card">
              {picture(e, "su-card-pic")}
              <div className="su-card-words">
                {e.startsAt && <p className="su-when">{longDate(e.startsAt)}</p>}
                <h3>{e.title}</h3>
                {place(e) && <p className="su-mu">{place(e)}</p>}
                <div className="su-card-foot">
                  <span className="su-price">{price(e)}</span>
                  {button(e)}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section ref={box} data-rz-section={section.id} style={design} className={cn("su su-sec", look === "cards" && "su-soft", isForm && look !== "photo" && look !== "bar" && "su-soft")}>
      {body}
      {open && (
        <Dialog event={open} host={box.current?.closest(".an-root") ?? null} style={design} onClose={() => setOpen(null)}>
          <Flow event={open} p={p} />
        </Dialog>
      )}
    </section>
  );
}

/** A row that slides sideways, with arrows when there is more than fits. */
function Slider({ wrap, head, children }: { wrap: string; head: ReactNode; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setMore(el.scrollWidth > el.clientWidth + 4);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [children]);
  const move = (way: 1 | -1) => track.current?.scrollBy({ left: way * (track.current.clientWidth * 0.8), behavior: "smooth" });

  return (
    <div className={wrap}>
      <div className="su-slide-top">
        {head || <span />}
        {more && (
          <div className="su-arrows">
            <button type="button" aria-label="Earlier events" onClick={() => move(-1)}>←</button>
            <button type="button" aria-label="More events" onClick={() => move(1)}>→</button>
          </div>
        )}
      </div>
      <div ref={track} className="su-track">{children}</div>
    </div>
  );
}

/** A window over the website: the event's name, then its form, then the ticket. */
function Dialog({ event, host, style, onClose, children }: { event: EventView; host: Element | null; style: CSSProperties; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // Runs once, so typing is not interrupted when the page behind draws again.
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const back = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", esc);
    return () => {
      html.style.overflow = before;
      document.removeEventListener("keydown", esc);
      back?.focus();
    };
  }, []);

  const facts = [when(event), place(event)].filter(Boolean).join(" · ");

  return createPortal(
    <div className="su su-over" style={style} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={event.title} className="su-panel">
        <div className="su-top">
          <div>
            <p className="su-title">{event.title}</p>
            {event.kind === "event" && facts && <p className="su-mu">{facts}</p>}
          </div>
          <button type="button" className="su-close" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="su-form su-in">{children}</div>
      </div>
    </div>,
    host ?? document.body,
  );
}

/** The same steps as the event's own page: the form, then a ticket for an event or a thank-you for a form. */
function Flow({ event, p }: { event: EventView; p: Paint }) {
  const key = `rz-ticket-${event.slug}`;
  const [ticket, setTicket] = useState<MyTicket | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [done, setDone] = useState(false);
  const [after, setAfter] = useState<After | null>(null);

  // A visitor who has registered before on this phone sees their ticket.
  useEffect(() => {
    if (event.kind !== "event") return;
    let kept: string | null = null;
    try {
      kept = window.localStorage.getItem(key);
    } catch {}
    if (!kept || !/^[A-Za-z0-9]{10}$/.test(kept)) return;
    let live = true;
    fetch(`/api/events/${event.slug}/tickets/${kept}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => live && r && setTicket(camelKeys<MyTicket>(r.data)))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [event.slug, event.kind, key]);

  function registered(mine: MyTicket | null) {
    if (mine && event.kind === "event") {
      setTicket(mine);
      setChoosing(Boolean(event.flyer));
      try {
        window.localStorage.setItem(key, mine.code);
        window.localStorage.setItem(`rz-name-${event.slug}`, mine.name ?? "");
      } catch {}
    } else {
      setAfter(mine?.after ?? null);
      setDone(true);
    }
  }

  if (ticket && choosing) return <WhereNext event={event} ticket={ticket} p={p} onSite onTicket={() => setChoosing(false)} />;
  if (ticket) {
    return (
      <TicketView
        event={event}
        ticket={ticket}
        p={p}
        onSite
        onAnother={() => {
          setTicket(null);
          try {
            window.localStorage.removeItem(key);
          } catch {}
        }}
      />
    );
  }
  if (done) {
    const url = after?.url?.startsWith("https://") ? after.url : null;
    return (
      <div className="su-thanks" role="status">
        <p className="su-title">Thank you</p>
        <p className="su-mu">{after?.message || "Your response has been sent."}</p>
        {url && <a href={url} rel="noopener noreferrer" className="su-btn">{after?.label || "Continue"}</a>}
      </div>
    );
  }
  if (event.closedReason) return <p className="su-thanks">{event.closedReason}</p>;
  return <RegisterForm event={event} p={p} jump={false} flat onDone={registered} />;
}
