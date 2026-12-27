"use client";

import { PayWaiting } from "@/components/PayWaiting";
import { usePayPopup } from "@/lib/pay-popup";
import QRCode from "qrcode";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { camelKeys } from "@/lib/camel";
import { eventLink, shareLink, naira, type EventView, type After, type MyTicket, type Question, type OtherPerson } from "@/lib/events";
import { loadImage } from "@/lib/flyer";
import { drawTicket, loadTicketFonts, TICKET_RATIO } from "@/lib/ticket-image";
import { CHECK_HREF } from "@/lib/events-host";
import { LiveTicket } from "./LiveTicket";
import { useLine, WaitingRoom } from "./WaitingLine";
import { ticketData } from "./ticket-data";
import { seatNote, TableGuests } from "./Seating";
import { OtherPeople, OtherTickets, ID_NOTE } from "./GroupTickets";
import { TopBar } from "./TopBar";
import { ContactOrganiser } from "./ContactOrganiser";
import { ThankYou } from "./ThankYou";
import { RefundBlock, RefundTerms } from "./RefundBlock";
import { PageGlow } from "./PageGlow";
import { ReportPage } from "./ReportPage";
import { EventHero, paint, type Paint } from "./EventDesigns";

/** The page guests get from the link: the event, its registration form, then their ticket. */
export function PublicEvent({ event, code }: { event: EventView; code: string | null }) {
  const p = paint(event);
  const key = `rz-ticket-${event.slug}`;
  const [ticket, setTicket] = useState<MyTicket | null>(null);
  const [filling, setFilling] = useState(event.kind === "form");
  const [done, setDone] = useState(false);
  // Straight after registering, a guest chooses where to go next.
  const [choosing, setChoosing] = useState(false);
  const [after, setAfter] = useState<After | null>(null);
  // Set when a form that takes money has been paid.
  const [receipt, setReceipt] = useState("");
  const [paid, setPaid] = useState<MyTicket | null>(null);
  const [notice, setNotice] = useState("");

  // Back from Paystack: ask until the payment is confirmed.
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("paid");
    if (!reference || !/^EV-[A-Z0-9]{12}$/.test(reference)) return;
    let live = true;
    let timer = 0;
    let tries = 0;
    const ask = async () => {
      const body = await fetch(`/api/events/${event.slug}/orders/${reference}/check`, { method: "POST" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!live) return;
      if (body?.status === "paid" && body.data) {
        const mine = camelKeys<MyTicket>(body.data);
        setNotice("");
        if (event.kind === "form") {
          setReceipt(mine.code);
          setPaid(mine);
          setAfter(mine.after ?? null);
          setDone(true);
          try {
            window.localStorage.removeItem(`rz-form-${event.slug}`);
          } catch {}
          return;
        }
        setTicket(mine);
        setChoosing(Boolean(event.flyer));
        try {
          window.localStorage.setItem(`rz-name-${event.slug}`, mine.name ?? "");
          window.localStorage.setItem(`rz-ticket-${event.slug}`, mine.code);
          window.localStorage.removeItem(`rz-form-${event.slug}`);
        } catch {}
      } else if (body?.status === "refund_due" || body?.status === "refunded") {
        setNotice("We couldn't keep a place for this payment, or it has been refunded. Your money is being sent back.");
      } else if (++tries < 8) {
        setNotice("Confirming your payment…");
        timer = window.setTimeout(ask, 3000);
      } else {
        setNotice("We haven't received a payment yet. If you were charged, your ticket will be emailed to you as soon as it arrives.");
      }
    };
    timer = window.setTimeout(ask, 0);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [event.slug, event.kind, event.flyer]);

  // Coming back: show the ticket from the link, or the one kept on this phone.
  useEffect(() => {
    let kept = code;
    try {
      kept ??= window.localStorage.getItem(key);
    } catch {}
    // A form's receipt only opens from the link in its email.
    if (!kept || (event.kind === "form" && !code)) return;
    let live = true;
    fetch(`/api/events/${event.slug}/tickets/${kept}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => {
        if (!live || !r) return;
        const mine = camelKeys<MyTicket>(r.data);
        if (event.kind !== "form") return setTicket(mine);
        setReceipt(mine.code);
        setPaid(mine);
        setDone(true);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [code, event.slug, event.kind, key]);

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
    window.scrollTo({ top: 0 });
  }

  const button = "flex h-14 w-full items-center justify-center rounded-full text-[16px] font-extrabold disabled:opacity-50";
  const action = event.closedReason ? (
    <p className="m-0 py-3 text-center font-bold">{event.closedReason}</p>
  ) : filling ? null : (
    <button type="button" onClick={() => setFilling(true)} className={`${button} lg:hidden`} style={{ background: p.accent, color: p.onAccent }}>
      {event.tickets.length ? "Get ticket" : "Register"}
    </button>
  );

  // On a computer an event sits beside its form; a form, a ticket or a thank-you is one column.
  const split = event.kind === "event" && !ticket && !done && !event.closedReason;
  const width = split ? "max-w-md lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start lg:gap-x-10" : event.kind === "form" && !done ? "max-w-[640px]" : "max-w-md";

  return (
    <div className="relative isolate min-h-dvh px-3 py-4 lg:py-10" style={{ background: p.dark ? p.page : "#f6f6f7", color: p.ink, colorScheme: p.dark ? "dark" : "light" }}>
      <PageGlow accent={p.accent} dark={p.dark} />
      <TopBar
        event={event}
        p={p}
        width={width.split(" ").filter((c) => c.includes("max-w")).join(" ")}
        action={event.kind === "event" && !ticket && !done && !event.closedReason ? (event.tickets.length ? "Get ticket" : "Register") : null}
        onAction={() => {
          setFilling(true);
          window.setTimeout(() => document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
        }}
      />
      <main className={`mx-auto grid gap-4 ${width}`}>
        {ticket && choosing ? (
          <WhereNext event={event} ticket={ticket} p={p} onTicket={() => { setChoosing(false); window.scrollTo({ top: 0 }); }} />
        ) : ticket ? (
          <TicketView event={event} ticket={ticket} p={p} onAnother={() => { setTicket(null); setFilling(true); try { window.localStorage.removeItem(key); } catch {} }} />
        ) : done ? (
          <div className="grid gap-4 py-24 text-center">
            <h1 className="m-0 text-3xl font-extrabold">{paid?.cancelled ? "Payment refunded" : receipt ? "Payment received" : "Thank you"}</h1>
            {receipt && <p className="m-0 font-mono text-lg font-bold tracking-widest">{receipt}</p>}
            {after?.message ? <ThankYou text={after.message} p={p} /> : <p className="m-0" style={{ color: p.soft }}>{`Your response to ${event.title} has been sent.`}</p>}
            {after && <Next after={after} p={p} auto={!receipt} />}
            {paid && <RefundBlock event={event} ticket={paid} p={p} />}
          </div>
        ) : (
          <>
            {notice && <p role="status" className={`m-0 rounded-[14px] border p-4 font-bold ${split ? "lg:col-span-2" : ""}`} style={{ borderColor: p.line }}>{notice}</p>}
            <EventHero event={event} action={action} noLogo />
            {event.flyer && event.flyerWhen === "both" && !filling && <Link href={`/e/${event.slug}/flyer`} className={`py-2 text-center text-sm font-bold underline ${split ? "lg:order-1 lg:col-span-2" : ""}`}>Make your &quot;I will be attending&quot; flyer</Link>}
            {!event.closedReason && (
              <div id="register" className={`scroll-mt-20 ${filling ? "" : "hidden lg:block"}`}>
                <RegisterForm event={event} p={p} jump={filling} onDone={registered} />
              </div>
            )}
          </>
        )}
        <a href="https://www.rezlify.com" className={`py-4 text-center text-[12px] no-underline ${split ? "lg:order-2 lg:col-span-2" : ""}`} style={{ color: p.soft }}>Powered by Rezlify</a>
        <div className={`-mt-4 grid ${split ? "lg:order-2 lg:col-span-2" : ""}`}>
          <ReportPage slug={event.slug} kind={event.kind} p={p} />
        </div>
      </main>
    </div>
  );
}

/** The organiser's next step. A form moves on by itself; a ticket waits for a tap. */
function Next({ after, p, auto }: { after: After; p: Paint; auto?: boolean }) {
  const url = after.url?.startsWith("https://") ? after.url : null;
  useEffect(() => {
    if (!auto || !url) return;
    const timer = window.setTimeout(() => window.location.assign(url), 5000);
    return () => window.clearTimeout(timer);
  }, [auto, url]);
  if (!url) return null;
  return (
    <>
      <a href={url} rel="noopener noreferrer" className="flex h-14 items-center justify-center rounded-full px-5 text-[16px] font-extrabold no-underline" style={{ background: p.accent, color: p.onAccent }}>{after.label || "Continue"}</a>
      {auto && <p className="m-0 text-center text-[12px]" style={{ color: p.soft }}>Taking you to {new URL(url).hostname} in a few seconds.</p>}
    </>
  );
}

export function WhereNext({ event, ticket, p, onTicket, onSite }: { event: EventView; ticket: MyTicket; p: Paint; onTicket: () => void; onSite?: boolean }) {
  const url = ticket.after?.url?.startsWith("https://") ? ticket.after.url : null;
  const choice = "flex min-h-14 items-center justify-center rounded-full px-5 py-3 text-center text-[16px] font-extrabold no-underline";
  return (
    <div className="grid gap-3 py-16 text-center">
      <h1 className="m-0 text-3xl font-extrabold">You&apos;re in{ticket.name ? `, ${ticket.name.split(" ")[0]}` : ""}</h1>
      {ticket.after?.message && <ThankYou text={ticket.after.message} p={p} />}
      <p className="m-0 mb-3 text-[15px]" style={{ color: p.soft }}>Where would you like to go next?</p>
      <Link href={onSite ? `${eventLink(event.slug)}/flyer` : `/e/${event.slug}/flyer`} className={choice} style={{ background: p.accent, color: p.onAccent }}>Make my &quot;I will be there&quot; flyer</Link>
      {url && <a href={url} rel="noopener noreferrer" className={`${choice} border-2`} style={{ borderColor: p.ink }}>{ticket.after?.label || "Continue"}</a>}
      <button type="button" onClick={onTicket} className="h-12 text-sm font-bold underline">See my ticket</button>
    </div>
  );
}

type Who = { name: string; phone: string; email: string; wantsUpdates: boolean; website: string };

function WhoFields({ who, setWho, price, isEvent, className, style }: { who: Who; setWho: (w: Who) => void; price: number; isEvent: boolean; className: string; style: React.CSSProperties }) {
  const label = "grid gap-1.5 text-sm font-bold";
  return (
    <>
          <label className={label}>Your name<input required minLength={2} maxLength={80} autoComplete="name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} className={className} style={style} /></label>
          <label className={label}>Phone number<input type="tel" autoComplete="tel" inputMode="tel" placeholder="0803 123 4567" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} className={className} style={style} /></label>
          <label className={label}>{price ? (isEvent ? "Email (your ticket is sent here)" : "Email (your receipt is sent here)") : "Email (or instead of phone)"}<input required={price > 0} type="email" autoComplete="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className={className} style={style} /></label>
    </>
  );
}

/** The questions to show for what has been answered so far. A follow-up waits for its answer. */
function visible(questions: Question[], answers: Record<string, string | string[]>) {
  const given: Record<string, string | string[]> = {};
  return questions.filter((q) => {
    if (q.showIf) {
      const value = given[q.showIf.id];
      if (!(Array.isArray(value) ? value.includes(q.showIf.is) : value === q.showIf.is)) return false;
    }
    if (answers[q.id] !== undefined) given[q.id] = answers[q.id];
    return true;
  });
}

export function RegisterForm({ event, p, jump, flat, onDone }: { event: EventView; p: Paint; jump: boolean; /** One box around the whole form, as an event has. */ flat?: boolean; onDone: (t: MyTicket | null) => void }) {
  const open = event.tickets.filter((t) => !t.soldOut);
  const [ticketId, setTicketId] = useState(open[0]?.id ?? null);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isEvent = event.kind === "event";
  const one = isEvent || flat;
  const price = event.tickets.find((t) => t.id === ticketId)?.priceNaira ?? 0;
  const [others, setOthers] = useState<OtherPerson[]>([]);
  const groupFields = event.groupFields ?? { email: "optional" as const, phone: "optional" as const, questions: false };
  const most = event.maxPerBooking ?? 1;
  // A whole table is one payment for all its seats.
  const table = event.tickets.find((t) => t.id === ticketId)?.tableSize ?? 0;
  const [guests, setGuests] = useState<string[]>([]);
  const groups = isEvent && !event.onePerPerson && most > 1 && !table;
  const draftKey = `rz-form-${event.slug}`;
  const line = useLine(event.slug);
  const { join } = line;
  // Tapping "Get ticket" takes a turn; so does starting to type.
  useEffect(() => {
    if (jump && isEvent) void join();
  }, [jump, isEvent, join]);
  // Paying needs a name and an email, on a form as much as on an event.
  const asksWho = isEvent || price > 0;
  // A form limited to one each needs something to tell people apart, unless it already insists on an email.
  const asksIdentity = !asksWho && Boolean(event.onePerPerson) && !event.questions.some((q) => q.type === "email" && q.required && !q.showIf);
  const [who, setWho] = useState({ name: "", phone: "", email: "", wantsUpdates: false, website: "" });

  // What was typed is kept on the phone, so a dropped network or a closed tab loses nothing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const kept = JSON.parse(window.localStorage.getItem(draftKey) ?? "null");
        if (kept) {
          setWho((w) => ({ ...w, ...kept.who }));
          setAnswers(kept.answers ?? {});
        }
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, [draftKey]);
  useEffect(() => {
    if (!who.name && !who.phone && !who.email && Object.keys(answers).length === 0) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ who, answers }));
    } catch {}
  }, [who, answers, draftKey]);

  // A changed form is a new payment: forget the one left unfinished.
  const popup = usePayPopup();
  const forgetPayment = popup.clear;
  useEffect(() => forgetPayment(), [who, answers, ticketId, others, guests, forgetPayment]);

  async function send(e: FormEvent) {
    e.preventDefault();
    // Pressing Enter again with the same details carries on with the same payment.
    if (popup.waiting) return void popup.pay(popup.waiting.url, popup.waiting.back);
    setBusy(true);
    setError("");
    try {
      const mine = await line.join();
      // Still waiting: the line shows, and what was typed stays.
      if (mine && mine.at - Date.now() > 1000) return;
      const res = await fetch(`/api/events/${event.slug}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ turn: mine?.turn, ticket_id: ticketId, name: who.name, phone: who.phone, email: who.email, wants_updates: who.wantsUpdates, website: who.website, table_guests: table ? guests.slice(0, table - 1) : undefined, others: groups ? others.slice(0, most - 1).map((o) => ({ ...o, name: o.name.trim(), answers: groupFields.questions ? Object.fromEntries(visible(event.questions, o.answers).map((q) => [q.id, o.answers[q.id]])) : {} })) : [], answers: Object.fromEntries(visible(event.questions, answers).map((q) => [q.id, answers[q.id]])) }),
      });
      const body = await res.json().catch(() => null);
      if (res.status === 429 && body?.line) return void line.place(body.line);
      if (res.status === 429) throw new Error("Too many tries from your network. Wait a minute, then try again.");
      if (!res.ok) throw new Error((Object.values(body?.errors ?? {})[0] as string[] | undefined)?.[0] ?? body?.message ?? "That did not send. Please try again.");
      // Paid tickets go to Paystack; what was typed stays until the payment is confirmed.
      if (body?.pay_url) return await popup.pay(body.pay_url, `${window.location.pathname}?paid=${body.reference}`);
      try {
        window.localStorage.removeItem(draftKey);
      } catch {}
      line.clear();
      onDone(body?.data ? camelKeys<MyTicket>(body.data) : null);
    } catch (err) {
      setError(err instanceof TypeError ? "No internet connection. Your answers are kept: try again." : err instanceof Error ? err.message : "That did not send.");
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-[14px] border bg-transparent px-4 py-3.5 text-[16px]";
  const style = { borderColor: p.line, color: p.ink };
  const label = "grid gap-1.5 text-sm font-bold";

  if (line.left > 0) return <WaitingRoom slug={event.slug} left={line.left} total={line.total} perMinute={line.perMinute} p={p} />;

  return (
    <form onSubmit={send} onFocusCapture={() => void join()} className={one ? "grid gap-4 p-5" : "grid gap-3"} style={one ? { background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` } : undefined} ref={(el) => { if (el && isEvent && jump && !el.dataset.seen) { el.dataset.seen = "1"; el.scrollIntoView({ behavior: "smooth" }); } }}>
      {line.waited && <p role="status" className={`m-0 rounded-[14px] border-2 p-3 text-center text-sm font-extrabold ${one ? "" : "mb-1"}`} style={{ borderColor: p.accent }}>It&apos;s your turn. Finish within 15 minutes.</p>}
      {event.tickets.length > 0 && (
        <div className={one ? "contents" : "grid gap-4 p-5"} style={one ? undefined : { background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` }}>
        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="mb-2 text-sm font-bold">{isEvent ? "Ticket" : "Payment"}</legend>
          {event.tickets.map((t) => (
            <label key={t.id} className="flex items-center justify-between gap-3 rounded-[14px] border-2 px-4 py-3.5" style={{ borderColor: ticketId === t.id ? p.ink : p.line, opacity: t.soldOut ? 0.5 : 1 }}>
              <span className="flex items-center gap-2.5 font-bold"><input type="radio" name="ticket" checked={ticketId === t.id} disabled={t.soldOut} onChange={() => setTicketId(t.id ?? null)} /><span>{t.name}{seatNote(t) && <span className="block text-[12px] font-normal" style={{ color: p.soft }}>{seatNote(t)}</span>}</span></span>
              <span className="font-bold">{t.soldOut ? "Sold out" : t.priceNaira ? naira(t.priceNaira) + (t.tableSize ? " a table" : "") : isEvent ? "Free" : "No payment"}</span>
            </label>
          ))}
        </fieldset>
        {!isEvent && asksWho && <WhoFields who={who} setWho={setWho} price={price} isEvent={isEvent} className={field} style={style} />}
        </div>
      )}
      {isEvent && <WhoFields who={who} setWho={setWho} price={price} isEvent={isEvent} className={field} style={style} />}
      {asksIdentity && (
        <div className={one ? "grid gap-3" : "grid gap-3 p-5"} style={one ? undefined : { background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` }}>
          <p className="m-0 text-sm font-bold">Your email or phone number *</p>
          <p className="m-0 text-[13px]" style={{ color: p.soft }}>One response per person. Fill at least one.</p>
          <label className={label}>Email<input type="email" autoComplete="email" required={!who.phone} value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className={field} style={style} /></label>
          <label className={label}>Phone number<input type="tel" autoComplete="tel" required={!who.email} value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} className={field} style={style} /></label>
        </div>
      )}
      {!asksIdentity && !isEvent && !price && event.sendEmail && !event.questions.some((q) => q.type === "email") && (
        <div className={one ? "" : "p-5"} style={one ? undefined : { background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` }}>
          <label className={label}>Email (we&apos;ll send you a confirmation)<input type="email" autoComplete="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className={field} style={style} /></label>
        </div>
      )}
      {groups && (
        <OtherPeople
          people={others}
          onChange={setOthers}
          paid={price > 0}
          most={most}
          fields={groupFields}
          p={p}
          questions={(person, i, change) =>
            visible(event.questions, person.answers).map((q) => (
              // Each person's choices are their own group on the page.
              <QuestionField key={q.id} q={{ ...q, id: `${q.id}-person${i}` }} value={person.answers[q.id]} onChange={(v) => change({ ...person, answers: { ...person.answers, [q.id]: v } })} className={field} style={style} />
            ))
          }
        />
      )}
      {table > 0 && <TableGuests size={table} names={guests} onChange={setGuests} className={field} style={style} />}
      {/* A form gives every question its own card. */}
      {visible(event.questions, answers).map((q) => (
        <div key={q.id} className={one ? "" : "p-5"} style={one ? undefined : { background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` }}>
          <QuestionField q={q} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} className={field} style={style} />
        </div>
      ))}
      {isEvent && (
        <label className="flex items-start gap-2.5 text-[13px]"><input type="checkbox" className="mt-0.5" checked={who.wantsUpdates} onChange={(e) => setWho({ ...who, wantsUpdates: e.target.checked })} />Tell me about this organiser&apos;s future events</label>
      )}
      {price > 0 && <RefundTerms event={event} p={p} />}
      {isEvent && <p className="m-0 text-[13px]" style={{ color: p.soft }}>Bring a valid ID. You may be asked for it before you are let in. Got a ticket from someone else? <a href={CHECK_HREF} target="_blank" rel="noopener" className="underline">Check it</a>.</p>}
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={who.website} onChange={(e) => setWho({ ...who, website: e.target.value })} className="absolute -left-[9999px]" />
      {error && <p role="alert" className="m-0 text-sm font-bold" style={{ color: p.dark ? "#ffb4ab" : "#b3261e" }}>{error}</p>}
      <PayWaiting popup={popup} style={{ background: p.accent, color: p.onAccent }} />
      <button type="submit" hidden={!!popup.waiting} disabled={busy} className="h-14 rounded-full text-[16px] font-extrabold disabled:opacity-50" style={{ background: p.accent, color: p.onAccent }}>
        {busy ? "Sending…" : price ? `Pay ${naira(price * (1 + (groups ? others.length : 0)))}` : isEvent ? "Complete registration" : "Send"}
      </button>
      <p className="m-0 text-center text-[12px]" style={{ color: p.soft }}>What you enter goes to the organiser. Never share passwords or PINs.</p>
    </form>
  );
}

function QuestionField({ q, value, onChange, className, style }: { q: Question; value: string | string[] | undefined; onChange: (v: string | string[]) => void; className: string; style: React.CSSProperties }) {
  const text = typeof value === "string" ? value : "";
  const picked = Array.isArray(value) ? value : [];
  const title = <>{q.label}{q.required ? " *" : ""}</>;

  if (q.type === "choice" || q.type === "checkboxes") {
    const many = q.type === "checkboxes";
    return (
      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="mb-2 text-sm font-bold">{title}</legend>
        {q.options.map((o) => (
          <label key={o} className="flex items-center gap-2.5 text-[15px]">
            <input type={many ? "checkbox" : "radio"} name={q.id} required={!many && q.required} checked={many ? picked.includes(o) : text === o} onChange={(e) => onChange(many ? (e.target.checked ? [...picked, o] : picked.filter((x) => x !== o)) : o)} />
            {o}
          </label>
        ))}
      </fieldset>
    );
  }

  if (q.type === "agree") {
    return (
      <label className="flex items-start gap-2.5 text-[15px] font-bold">
        <input type="checkbox" className="mt-1" required checked={text === "Yes"} onChange={(e) => onChange(e.target.checked ? "Yes" : "")} />
        <span>{title}</span>
      </label>
    );
  }

  if (q.type === "rating" || q.type === "scale") {
    const stars = q.type === "rating";
    return (
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 text-sm font-bold">{title}</legend>
        <div className="flex gap-2">
          {["1", "2", "3", "4", "5"].map((n) => {
            const on = stars ? Number(n) <= Number(text) : n === text;
            return (
              <label key={n} className={`relative flex h-12 flex-1 cursor-pointer items-center justify-center rounded-[14px] border-2 font-bold has-focus-visible:outline-2 ${stars ? "text-2xl" : "text-base"}`} style={{ borderColor: on ? (style.color as string) : (style.borderColor as string) }}>
                <input type="radio" name={q.id} value={n} required={q.required} checked={n === text} onChange={() => onChange(n)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={stars ? `${n} out of 5 stars` : n} />
                <span aria-hidden="true">{stars ? (on ? "★" : "☆") : n}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (q.type === "dropdown") {
    return (
      <label className="grid gap-1.5 text-sm font-bold">
        <span>{title}</span>
        <select required={q.required} value={text} onChange={(e) => onChange(e.target.value)} className={className} style={style}>
          <option value="">Choose…</option>
          {q.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
    );
  }

  const type = { email: "email", phone: "tel", number: "number", date: "date", time: "time", text: "text", long: "text" }[q.type];
  return (
    <label className="grid gap-1.5 text-sm font-bold">
      <span>{title}</span>
      {q.type === "long" ? (
        <textarea required={q.required} rows={4} maxLength={2000} value={text} onChange={(e) => onChange(e.target.value)} className={className} style={style} />
      ) : (
        <input type={type} required={q.required} maxLength={300} value={text} onChange={(e) => onChange(e.target.value)} className={className} style={style} />
      )}
    </label>
  );
}

export function TicketView({ event, ticket, p, onAnother, onSite }: { event: EventView; ticket: MyTicket; p: Paint; onAnother: () => void; /** Shown inside someone's website, not on the event's own page. */ onSite?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const flyer = onSite ? `${eventLink(event.slug)}/flyer` : `/e/${event.slug}/flyer`;

  useEffect(() => {
    const url = new URL(eventLink(event.slug), window.location.origin);
    url.searchParams.set("t", ticket.code);
    let live = true;
    void (async () => {
      const [qr, logo, banner] = await Promise.all([
        QRCode.toDataURL(url.toString(), { width: 640, margin: 1 }).then(loadImage).catch(() => null),
        event.logoUrl ? loadImage(`/api/events/${event.slug}/logo`).catch(() => null) : null,
        event.bannerUrl ? loadImage(`/api/events/${event.slug}/banner`).catch(() => null) : null,
        loadTicketFonts(),
        document.fonts.ready,
      ]);
      if (live && canvas.current) drawTicket(canvas.current, ticketData(event, ticket, { qr, logo, banner }));
    })();
    // The address now opens this ticket again.
    if (!onSite) window.history.replaceState(null, "", `?t=${ticket.code}`);
    return () => {
      live = false;
    };
  }, [event, ticket, onSite]);

  async function keep() {
    const blob = await new Promise<Blob | null>((done) => canvas.current?.toBlob(done, "image/png"));
    if (!blob) return;
    const file = new File([blob], `ticket-${ticket.code}.png`, { type: "image/png" });
    // A phone offers "Save image" from its share sheet; a computer just downloads.
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => undefined);
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  if (ticket.cancelled) {
    return (
      <div className="grid gap-4 py-16 text-center">
        <h1 className="m-0 text-3xl font-extrabold">This ticket was refunded</h1>
        {!ticket.live && <p className="m-0 font-mono text-lg font-bold tracking-widest">{ticket.code}</p>}
        <p className="m-0 text-sm" style={{ color: p.soft }}>It no longer gets anyone in to {event.title}.</p>
        <RefundBlock event={event} ticket={ticket} p={p} />
        <button type="button" onClick={onAnother} className="text-sm font-bold underline">Register again</button>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <h1 className="m-0 pt-4 text-center text-3xl font-extrabold">You&apos;re in{ticket.name ? `, ${ticket.name.split(" ")[0]}` : ""}</h1>
      {ticket.seat && !ticket.live && <p className="m-0 text-center text-xl font-extrabold">{ticket.seat}</p>}
      {ticket.live ? <LiveTicket event={event} ticket={ticket} p={p} /> : (
        <>
      <canvas ref={canvas} role="img" aria-label={`Your ticket for ${event.title}. Code ${ticket.code}`} className="block w-full border" style={{ borderColor: p.line, borderRadius: p.radius, aspectRatio: TICKET_RATIO }} />
      <button type="button" onClick={() => void keep()} className="h-14 rounded-full text-[16px] font-extrabold" style={{ background: p.ink, color: p.page }}>Save my ticket</button>
      <p className="m-0 text-center text-sm" style={{ color: p.soft }}>{ticket.checkedIn ? "Checked in" : event.isOnline ? "Keep this picture for your ticket code." : "Show this picture at the door."}</p>
        </>
      )}
      {ticket.others && ticket.others.length > 0 && <OtherTickets event={event} others={ticket.others} p={p} />}
      <p className="m-0 text-center text-[13px] font-semibold">{ticket.group ? ID_NOTE : "Bring a valid ID. You may be asked for it before you are let in."}</p>
      {!ticket.live && <p className="m-0 text-center text-[13px]" style={{ color: p.soft }}>Anyone can check this code is real at <a href={CHECK_HREF} className="underline">events.rezlify.com/check</a></p>}
      {ticket.after?.message && <ThankYou text={ticket.after.message} p={p} />}
      {ticket.after && <Next after={ticket.after} p={p} />}
      {event.isOnline && (ticket.joinUrl?.startsWith("https://")
        ? <a href={ticket.joinUrl} target="_blank" rel="noopener noreferrer" className="flex h-14 items-center justify-center rounded-full text-[16px] font-extrabold no-underline" style={{ background: p.accent, color: p.onAccent }}>Join event</a>
        : <p className="m-0 text-center text-sm font-bold">The meeting link isn&apos;t added yet. Open this ticket again closer to the time.</p>)}
      {event.flyer && <Link href={flyer} className="flex h-14 items-center justify-center rounded-full border-2 text-[16px] font-extrabold no-underline" style={{ borderColor: p.ink }}>Make my &quot;I will be there&quot; flyer</Link>}
      <a href={`https://wa.me/?text=${encodeURIComponent(`I'll be at ${event.title}. Join me: ${shareLink(event)}`)}`} target="_blank" rel="noopener" className="flex h-14 items-center justify-center rounded-full text-[16px] font-extrabold no-underline" style={{ background: p.accent, color: p.onAccent }}>Invite a friend on WhatsApp</a>
      <ContactOrganiser phone={event.contactPhone} title={event.title} line={p.line} />
      <RefundBlock event={event} ticket={ticket} p={p} />
      <button type="button" onClick={onAnother} className="text-sm font-bold underline">Register someone else</button>
    </div>
  );
}
