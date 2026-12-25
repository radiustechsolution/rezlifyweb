"use client";

import { useEffect, useState } from "react";
import { TicketStyles } from "./TicketStyles";
import { styleOf, toneOf } from "@/lib/ticket-image";
import { removeLogoBackground } from "@/lib/logo-bg";
import { ACCENTS, checkShortLink, DESIGNS, eventLink, removeEvent, removeImage, saveEvent, uploadImage, type OwnerEvent, type Question, type QuestionType, type Theme, type Ticket, naira } from "@/lib/events";
import { studioHref } from "@/lib/studio-host";
import { shrinkImage } from "@/lib/shrink-image";
import { cn } from "@/lib/utils";
import { EventHero, paint } from "./EventDesigns";
import { area, btn, card, input, label, primary, problem } from "./ui";
import { QuestionMover, useQuestionDrag } from "./QuestionMover";
import { DescriptionBox } from "./DescriptionBox";
import { AiStart, type AiDraft } from "./AiStart";

const TYPES: [QuestionType, string][] = [
  ["text", "Short answer"], ["long", "Long answer"], ["choice", "Pick one"], ["checkboxes", "Pick several"], ["dropdown", "Dropdown list"], ["rating", "Star rating"], ["scale", "Scale 1 to 5"], ["time", "Time"], ["agree", "I agree (tick)"],
  ["number", "Number"], ["date", "Date"], ["email", "Email"], ["phone", "Phone"],
];

/** "2027-03-13T10:00" in Lagos time, which is what a date box shows. */
const toBox = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 16) : "");
const fromBox = (value: string) => (value ? `${value}:00+01:00` : null);

type Draft = Question & { typed: string };

const newId = () => Array.from({ length: 8 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");
const picks = (type: QuestionType) => type === "choice" || type === "checkboxes" || type === "dropdown";
/** The answers a follow-up question can wait for. */
const answersOf = (q: Draft) => (q.type === "agree" ? ["Yes"] : picks(q.type) ? q.typed.split("\n").map((o) => o.trim().slice(0, 100)).filter(Boolean) : []);

export function EventEditor({ event, onSaved, onDeleted }: { event: OwnerEvent; onSaved: (message: string) => Promise<void>; onDeleted: () => Promise<void> }) {
  const [f, setF] = useState({
    title: event.title,
    subtitle: event.subtitle ?? "",
    senderName: event.senderName ?? "",
    replyTo: event.replyTo ?? "",
    shortCode: event.shortCode ?? "",
    contactPhone: event.contactPhone ?? "",
    description: event.description ?? "",
    venue: event.venue ?? "",
    joinUrl: event.joinUrl ?? "",
    thanksMessage: event.thanksMessage ?? "",
    redirectUrl: event.redirectUrl ?? "",
    redirectLabel: event.redirectLabel ?? "",
    city: event.city ?? "",
    startsAt: toBox(event.startsAt),
    endsAt: toBox(event.endsAt),
    capacity: event.capacity ? String(event.capacity) : "",
  });
  const [online, setOnline] = useState(Boolean(event.isOnline));
  const [design, setDesign] = useState(event.design);
  const [theme, setTheme] = useState<Theme>({ accent: "#0a7a55", dark: false, rounded: true, header: true, ...event.theme });
  const [tickets, setTickets] = useState<Ticket[]>(event.tickets);
  const [refundsOn, setRefundsOn] = useState(Boolean(event.refunds));
  const [refundDays, setRefundDays] = useState(event.refunds?.days ?? 3);
  const [questions, setQuestions] = useState<Draft[]>(event.questions.map((q) => ({ ...q, typed: q.options.join("\n") })));
  const questionDrag = useQuestionDrag(questions, setQuestions);
  const [flyerOn, setFlyerOn] = useState(event.flyerOn);
  const [flyerWhen, setFlyerWhen] = useState(event.flyerWhen ?? "after");
  const [groupFields, setGroupFields] = useState(event.groupFields ?? { email: "optional" as const, phone: "optional" as const, questions: false });
  const [maxPerBooking, setMaxPerBooking] = useState(event.maxPerBooking ?? 1);
  const [contactOn, setContactOn] = useState(Boolean(event.contactPhone));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isEvent = event.kind === "event";
  const [sendEmail, setSendEmail] = useState(event.sendEmail ?? isEvent);
  const [onePerPerson, setOnePerPerson] = useState(event.onePerPerson ?? false);

  // A new short link has to be confirmed free before anything can be saved.
  const link = f.shortCode.replace(/^-+|-+$/g, "");
  const newLink = link !== "" && link !== (event.shortCode ?? "");
  const [linkCheck, setLinkCheck] = useState({ code: "", ok: false, message: "" });
  const [linkTry, setLinkTry] = useState(0);
  const checked = newLink && linkCheck.code === link;
  const linkBlocked = newLink && !(checked && linkCheck.ok);
  useEffect(() => {
    if (!newLink) return;
    let stale = false;
    const timer = setTimeout(() => {
      checkShortLink(link, event.id)
        .then((r) => { if (!stale) setLinkCheck({ code: link, ok: r.available, message: r.message }); })
        .catch(() => { if (!stale) setLinkCheck({ code: link, ok: false, message: "We couldn't check that link." }); });
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [link, newLink, linkTry, event.id]);

  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });
  const question = (i: number, change: Partial<Draft>) => setQuestions(questions.map((q, n) => (n === i ? { ...q, ...change } : q)));

  async function save(status?: OwnerEvent["status"]) {
    setBusy(true);
    setError("");
    try {
      await saveEvent(event.id, {
        title: f.title,
        subtitle: f.subtitle.trim() || null,
        sender_name: f.senderName.trim() || null,
        reply_to: f.replyTo.trim() || null,
        short_code: f.shortCode.replace(/^-+|-+$/g, "") || null,
        contact_phone: contactOn ? f.contactPhone.trim() || null : null,
        ...(isEvent ? { max_per_booking: maxPerBooking, group_fields: groupFields } : {}),
        description: f.description || null,
        is_online: online,
        thanks_message: f.thanksMessage.trim() || null,
        redirect_url: f.redirectUrl.trim() || null,
        redirect_label: f.redirectLabel.trim() || null,
        join_url: online ? f.joinUrl.trim() || null : null,
        venue: f.venue || null,
        city: f.city || null,
        starts_at: fromBox(f.startsAt),
        ends_at: fromBox(f.endsAt),
        capacity: f.capacity ? Number(f.capacity) : null,
        design,
        theme,
        send_email: sendEmail,
        refunds: refundsOn,
        refund_days: refundDays,
        ...(isEvent ? { flyer_on: flyerOn, flyer_when: flyerWhen } : {}),
        one_per_person: onePerPerson,
        tickets: tickets.map((t) => ({ id: t.id, name: t.name, price_naira: t.priceNaira || 0, capacity: t.capacity || null })),
        questions: questions.map((q) => ({ id: q.id || undefined, label: q.label, type: q.type, required: q.required, options: q.typed.split("\n"), show_if: q.showIf ?? null })),
        ...(status ? { status } : {}),
      });
      await onSaved(status === "open" ? "Your page is live. Share the link." : status === "closed" ? "Registration is closed." : "Saved.");
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  /** Puts the AI's draft into the empty parts only. Nothing is saved until Save is pressed. */
  async function fillFromAi(draft: AiDraft, notes: string[], photo: File | null) {
    const filled: string[] = [];
    const next = { ...f };
    const put = (key: "subtitle" | "description" | "venue" | "city" | "startsAt" | "endsAt", value: string | undefined, name: string) => {
      if (value && !next[key].trim()) {
        next[key] = value;
        filled.push(name);
      }
    };
    put("subtitle", draft.subtitle, "subtitle");
    put("description", draft.description, "description");
    if (isEvent) {
      if (draft.is_online && !f.venue.trim()) {
        setOnline(true);
        filled.push("online");
      } else if (!online) {
        put("venue", draft.venue, "venue");
        put("city", draft.city, "city");
      }
      put("startsAt", draft.starts_at?.slice(0, 16), "start time");
      if (next.startsAt === draft.starts_at?.slice(0, 16)) put("endsAt", draft.ends_at?.slice(0, 16), "end time");
    }
    setF(next);
    // Tickets are only replaced while they are still the starting free one and nobody has one.
    const untouched = event.registered === 0 && tickets.every((t) => !t.priceNaira);
    if (untouched && draft.tickets?.some((t) => t.price_naira > 0)) {
      setTickets(draft.tickets.map((t) => ({ name: t.name, priceNaira: t.price_naira })));
      filled.push("tickets");
    }
    if (questions.length === 0 && draft.questions?.length) {
      setQuestions(draft.questions.map((q) => ({ ...q, id: newId(), typed: q.options.join("\n") })));
      filled.push("questions");
    }
    if (photo) {
      await picture("banner", photo);
      filled.push("header photo");
    }
    const still = notes.filter((n) => {
      if (n.startsWith("No price")) return false;
      if (n === "Add the venue.") return !next.venue.trim() && !online;
      if (n === "Check every price.") return filled.includes("tickets");
      if (/date|time/i.test(n)) return filled.includes("start time") || !next.startsAt;
      return true;
    });
    const result = filled.length ? `Filled in: ${filled.join(", ")}. Check them, then save.` : "There was nothing empty we could fill.";
    return [result, ...still].join(" ");
  }

  async function picture(kind: "banner" | "logo", file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      // A logo keeps its see-through background.
      await uploadImage(event.id, kind, kind === "logo" ? file : await shrinkImage(file));
      await onSaved("Picture added.");
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  async function unpicture(kind: "banner" | "logo") {
    setBusy(true);
    setError("");
    try {
      await removeImage(event.id, kind);
      await onSaved("Picture removed.");
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  // The new logo is shown first; nothing is saved until it is accepted.
  const [cut, setCut] = useState<{ file: File; url: string } | null>(null);

  async function cutLogo() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/me/events/${event.id}/logo-file`);
      if (!res.ok) throw new Error("The logo could not be opened. Upload it again.");
      const file = await removeLogoBackground(await res.blob());
      setCut({ file, url: URL.createObjectURL(file) });
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  function dropCut() {
    if (cut) URL.revokeObjectURL(cut.url);
    setCut(null);
  }

  async function keepCut() {
    if (!cut) return;
    await picture("logo", cut.file);
    dropCut();
  }

  const preview = { ...event, ...f, isOnline: online, ...(online ? { venue: "Online", city: "" } : {}), design, theme, startsAt: fromBox(f.startsAt), endsAt: fromBox(f.endsAt), closedReason: null, contactPhone: contactOn ? f.contactPhone || null : null };
  const p = paint(preview);

  return (
    <div className="mt-5 grid items-start gap-5 [&_*]:min-w-0 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid gap-4">
        {event.kind !== "flyer" && <AiStart editing={{ kind: isEvent ? "event" : "form", title: f.title, hasPhoto: Boolean(event.bannerUrl), onFill: fillFromAi }} />}
        <section className={cn(card, "grid gap-3")}>
          <label className={label}>Name<input className={input} value={f.title} onChange={set("title")} maxLength={120} /></label>
          <label className={label}>Subtitle (optional)<input className={input} value={f.subtitle} onChange={set("subtitle")} maxLength={160} placeholder="One short line under the name" /></label>
          <label className={label}>Short link (optional)
            <span className="flex items-center gap-2">
              <span className="shrink-0 text-[13px] font-normal text-muted">rezlify.com/s/</span>
              <input className={input} value={f.shortCode} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="agent2027" onChange={(e) => setF((now) => ({ ...now, shortCode: e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-{2,}/g, "-") }))} />
            </span>
            {newLink && (
              <span role="status" className={cn("text-[12px] font-bold", !checked ? "text-muted" : linkCheck.ok ? "text-brand-500" : "text-red-600")}>
                {checked ? linkCheck.message : "Checking…"}
                {checked && !linkCheck.ok && <button type="button" className="ml-2 underline" onClick={(e) => { e.preventDefault(); setLinkCheck({ code: "", ok: false, message: "" }); setLinkTry((t) => t + 1); }}>Check again</button>}
              </span>
            )}
            <span className="text-[12px] font-normal text-muted">Save, then use Share to send it. Changing it stops the old short link working.</span>
          </label>
          <div className={label}>Description<DescriptionBox className={area} value={f.description} onChange={(description) => setF((now) => ({ ...now, description }))} /></div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-500" checked={contactOn} onChange={(e) => setContactOn(e.target.checked)} />
            <span>
              Let people contact me on WhatsApp
              <span className="block text-[13px] font-normal text-muted">Adds a button to your page. Your number is visible to anyone with the link.</span>
            </span>
          </label>
          {contactOn && <label className={label}>WhatsApp number<input className={input} type="tel" inputMode="tel" placeholder="0803 123 4567" value={f.contactPhone} onChange={set("contactPhone")} maxLength={30} /></label>}
          {isEvent && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex gap-2 sm:col-span-2" role="group" aria-label="Where it happens">
                {[false, true].map((value) => (
                  <button key={String(value)} type="button" aria-pressed={online === value} className={online === value ? primary : btn} onClick={() => { setOnline(value); if (!value && f.venue === "Online") setF({ ...f, venue: "" }); }}>{value ? "Online" : "In person"}</button>
                ))}
              </div>
              {online ? (
                <label className={cn(label, "sm:col-span-2")}>Meeting link (only guests with a ticket see it)<input type="url" inputMode="url" className={input} value={f.joinUrl} onChange={set("joinUrl")} maxLength={500} placeholder="https://" /></label>
              ) : (
                <>
                  <label className={label}>Venue<input className={input} value={f.venue} onChange={set("venue")} maxLength={160} /></label>
                  <label className={label}>City<input className={input} value={f.city} onChange={set("city")} maxLength={80} /></label>
                </>
              )}
              <label className={label}>Starts<input type="datetime-local" className={input} value={f.startsAt} onChange={set("startsAt")} /></label>
              <label className={label}>Ends<input type="datetime-local" className={input} value={f.endsAt} onChange={set("endsAt")} /></label>
            </div>
          )}
          <label className={label}>Most {isEvent ? "guests" : "responses"} (leave empty for no limit)<input type="number" min={1} className={input} value={f.capacity} onChange={set("capacity")} /></label>
        </section>

        {event.kind !== "flyer" && (
          <section className={cn(card, "grid gap-2")}>
            <h2 className="m-0 text-[15px] font-extrabold">{isEvent ? "Tickets" : "Payment (optional)"}</h2>
            <p className="m-0 text-[13px] text-muted">
              {isEvent ? "Leave the price empty for a free ticket." : "Add an amount only if this form should collect money."} On paid {isEvent ? "tickets" : "forms"} Rezlify keeps {event.money.feePercent}%{event.money.feePayer === "owner" ? ", and Paystack's charge (about 1.5%, plus ₦100 from ₦2,500) comes out of your share" : ""}. You are paid {!isEvent && refundsOn ? "once the time to ask for a refund ends, about" : ""} {event.money.releaseHours} hours after {!isEvent ? "each payment" : event.money.releaseWhen === "after_event" ? "the event ends" : "each sale"}.
            </p>
            {event.money.sold > 0 && <p className="m-0 text-[13px] font-bold">{event.money.sold} {isEvent ? "sold" : "paid"}. Your share so far: {naira(event.money.earned / 100)}.</p>}
            {tickets.some((t) => t.priceNaira > 0) && !event.money.hasBankAccount && (
              <p className="m-0 text-[13px] font-bold">Add your bank account under <a className="underline" href={studioHref("/account/website/earnings")}>Earnings</a> so you can be paid.</p>
            )}
            {tickets.map((t, i) => (
              <div key={t.id ?? `new-${i}`} className="flex flex-wrap gap-2 sm:flex-nowrap">
                <input aria-label={isEvent ? "Ticket name" : "What they pay for"} className={cn(input, "min-w-0 flex-1 basis-full sm:basis-0")} value={t.name} maxLength={60} onChange={(e) => setTickets(tickets.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)))} />
                <input aria-label="Price in naira" type="number" min={0} inputMode="numeric" placeholder="Free" className={cn(input, "w-32 shrink-0")} value={t.priceNaira || ""} onChange={(e) => setTickets(tickets.map((x, n) => (n === i ? { ...x, priceNaira: Math.max(0, Math.floor(Number(e.target.value) || 0)) } : x)))} />
                <input aria-label="Number available" type="number" min={1} placeholder="No limit" className={cn(input, "w-32 shrink-0")} value={t.capacity ?? ""} onChange={(e) => setTickets(tickets.map((x, n) => (n === i ? { ...x, capacity: Number(e.target.value) || null } : x)))} />
                <button type="button" className={btn} aria-label={isEvent ? "Remove ticket" : "Remove amount"} onClick={() => setTickets(tickets.filter((_, n) => n !== i))}>✕</button>
              </div>
            ))}
            {tickets.length < 10 && <button type="button" className={cn(btn, "justify-self-start")} onClick={() => setTickets([...tickets, { name: isEvent ? "" : "Payment", priceNaira: 0 }])}>{isEvent ? "Add ticket" : "Add amount"}</button>}
            {tickets.some((t) => t.priceNaira > 0) && (
              <div className="mt-2 grid gap-2 border-t border-line pt-3">
                <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
                  <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-500" checked={refundsOn} onChange={(e) => setRefundsOn(e.target.checked)} />
                  <span>
                    Let buyers ask for a refund
                    <span className="block text-[13px] font-normal text-muted">{refundsOn ? "You decide each request. Their money is held until it is too late to ask." : "Off. You can still refund someone yourself while we hold their money."}</span>
                  </span>
                </label>
                {refundsOn && (
                  <label className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                    They can ask until
                    <select className={cn(input, "w-28")} value={refundDays} onChange={(e) => setRefundDays(Number(e.target.value))}>
                      {[1, 3, 7].map((n) => <option key={n} value={n}>{n === 1 ? "1 day" : `${n} days`}</option>)}
                    </select>
                    {isEvent ? "before the event" : "after paying"}
                  </label>
                )}
              </div>
            )}
          </section>
        )}

        <section className={cn(card, "grid gap-3")}>
          <h2 className="m-0 text-[15px] font-extrabold">Questions</h2>
          {isEvent && <p className="m-0 text-[13px] text-muted">Name, phone and email are already asked.</p>}
          {questions.map((q, i) => (
            <div key={q.id || `new-${i}`} data-question={q.id} className={"grid gap-2 rounded-[12px] border border-line p-3" + questionDrag.look(q.id)}>
              <QuestionMover list={questions} index={i} setList={setQuestions} onDrag={(e) => questionDrag.start(q.id, e)} />
              <input aria-label="Question" placeholder={q.type === "agree" ? "What they agree to" : "Your question"} className={input} value={q.label} maxLength={200} onChange={(e) => question(i, { label: e.target.value })} />
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Answer type" className={cn(input, "w-44")} value={q.type} onChange={(e) => question(i, { type: e.target.value as QuestionType })}>
                  {TYPES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                </select>
                <label className="flex items-center gap-1.5 text-[13px] font-semibold"><input type="checkbox" checked={q.required || q.type === "agree"} disabled={q.type === "agree"} onChange={(e) => question(i, { required: e.target.checked })} />Required</label>
                <button type="button" className={cn(btn, "ml-auto")} onClick={() => setQuestions(questions.filter((_, n) => n !== i))}>Remove</button>
              </div>
              {(q.type === "choice" || q.type === "checkboxes" || q.type === "dropdown") && <textarea aria-label="Options, one on each line" placeholder="One option on each line" rows={3} className={area} value={q.typed} onChange={(e) => question(i, { typed: e.target.value })} />}
              {picks(q.type) && (
                <div className="flex flex-wrap gap-2">
                  {!q.typed.trim() && <button type="button" className={btn} onClick={() => question(i, { typed: "Yes\nNo" })}>Use Yes / No</button>}
                  {answersOf(q).length > 0 && questions.length < 30 && (
                    <button type="button" className={btn} onClick={() => setQuestions([...questions.slice(0, i + 1), { id: newId(), label: "", type: "text", required: false, options: [], typed: "", showIf: { id: q.id, is: answersOf(q)[0] } }, ...questions.slice(i + 1)])}>Add follow-up</button>
                  )}
                </div>
              )}
              {(q.showIf || questions.slice(0, i).some((p) => answersOf(p).length > 0)) && (
                <label className="grid gap-1 text-[13px] font-semibold">
                  When to show it
                  <select
                    className={input}
                    value={q.showIf ? JSON.stringify([q.showIf.id, q.showIf.is]) : ""}
                    onChange={(e) => {
                      const [id, is] = e.target.value ? (JSON.parse(e.target.value) as [string, string]) : ["", ""];
                      question(i, { showIf: id ? { id, is } : null });
                    }}
                  >
                    <option value="">Always</option>
                    {q.showIf && !questions.slice(0, i).some((p) => p.id === q.showIf?.id && answersOf(p).includes(q.showIf.is)) && (
                      <option value={JSON.stringify([q.showIf.id, q.showIf.is])}>That answer changed: choose again</option>
                    )}
                    {questions.slice(0, i).flatMap((p, n) =>
                      answersOf(p).map((o) => (
                        <option key={`${p.id}:${o}`} value={JSON.stringify([p.id, o])}>
                          Only if “{p.label || `Question ${n + 1}`}” is {o}
                        </option>
                      )),
                    )}
                  </select>
                </label>
              )}
            </div>
          ))}
          {questions.length < 30 && <button type="button" className={cn(btn, "justify-self-start")} onClick={() => setQuestions([...questions, { id: newId(), label: "", type: "text", required: false, options: [], typed: "" }])}>Add question</button>}
        </section>

        <section className={cn(card, "grid gap-6")}>
          <div className="grid gap-3">
            <h2 className="m-0 text-[15px] font-extrabold">Design</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {DESIGNS.map(([key, name, hint]) => (
                <button key={key} type="button" aria-pressed={design === key} onClick={() => setDesign(key)} className={cn("rounded-[12px] border-2 p-3 text-left", design === key ? "border-brand-500 bg-brand-500/10" : "border-line")}>
                  <span className="block text-sm font-extrabold">{name}</span>
                  <span className="block text-[12px] text-muted">{hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 border-t border-line pt-5">
            <h3 className="m-0 text-[13px] font-extrabold">Colour</h3>
            <div className="flex flex-wrap items-center gap-3">
              {ACCENTS.map((hex) => <button key={hex} type="button" aria-label={`Colour ${hex}`} aria-pressed={theme.accent === hex} onClick={() => setTheme({ ...theme, accent: hex })} className={cn("size-9 rounded-full ring-offset-2 ring-offset-card", theme.accent === hex ? "ring-2 ring-ink" : "ring-1 ring-line")} style={{ background: hex }} />)}
              <label className="flex cursor-pointer items-center gap-2 rounded-full border border-line-strong py-1 pl-1 pr-3 text-[13px] font-semibold">
                <span className="size-7 rounded-full border border-line" style={{ background: theme.accent }} />
                Your colour
                <input type="color" value={theme.accent} onChange={(e) => setTheme({ ...theme, accent: e.target.value })} className="sr-only" />
              </label>
            </div>
          </div>

          {isEvent && <TicketStyles event={preview} value={styleOf(theme.ticket)} tone={toneOf(theme.tone)} onChange={(ticket) => setTheme({ ...theme, ticket })} onTone={(tone) => setTheme({ ...theme, tone })} />}

          <div className="grid gap-1 border-t border-line pt-5">
            {([["dark", "Dark page"], ["rounded", "Rounded corners"], ["header", "Colour header"]] as const).map(([key, name]) => (
              <label key={key} className="flex cursor-pointer items-center justify-between py-2 text-sm font-semibold">{name}<input type="checkbox" className="size-5 accent-brand-500" checked={Boolean(theme[key])} onChange={(e) => setTheme({ ...theme, [key]: e.target.checked })} /></label>
            ))}
          </div>

          <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            {([["banner", "Header photo", event.bannerUrl, isEvent ? "Best: 1080 × 1350" : "Best: 1600 × 400"], ["logo", "Logo", event.logoUrl, "A PNG with no background"]] as const).map(([kind, name, url, hint]) => (
              <div key={kind} className="grid content-start gap-2">
                <span className="text-[13px] font-extrabold">{name}</span>
                <label className="flex h-32 cursor-pointer items-center justify-center overflow-hidden rounded-[12px] border-2 border-dashed border-line-strong text-sm font-bold focus-within:border-brand-500">
                  {url ? <img src={url} alt="" className="size-full object-contain p-2" /> : <span>+ Add {name.toLowerCase()}</span>}
                  <input type="file" className="sr-only" aria-label={name} disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={(e) => { void picture(kind, e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <span className="text-[12px] text-muted">{url ? "Tap the picture to change it." : hint}</span>
                {url && <button type="button" className={cn(btn, "justify-self-start")} disabled={busy} aria-label={`Remove ${name.toLowerCase()}`} onClick={() => void unpicture(kind)}>Remove</button>}
                {kind === "logo" && url && !cut && <button type="button" className={cn(btn, "justify-self-start")} disabled={busy} onClick={() => void cutLogo()}>Remove background</button>}
                {kind === "logo" && cut && (
                  <div className="grid gap-2">
                    <img src={cut.url} alt="Logo without its background" className="h-32 w-full rounded-[12px] border border-line object-contain p-2" style={{ background: "repeating-conic-gradient(#cfd4d2 0% 25%, #fff 0% 50%) 0 0 / 16px 16px" }} />
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={primary} disabled={busy} onClick={() => void keepCut()}>Use this</button>
                      <button type="button" className={btn} disabled={busy} onClick={dropCut}>Keep original</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className={cn(card, "grid gap-4")}>
          <h2 className="m-0 text-[15px] font-extrabold">{isEvent ? "After someone registers" : "After someone submits"}</h2>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-500" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
            <span>{isEvent ? "Email the ticket to guests who give an email address" : "Email a confirmation to people who respond"}</span>
          </label>
          {sendEmail && (
            <div className="grid gap-3 rounded-[12px] border border-line p-3">
              <label className={label}>Emails come from
                <input className={input} value={f.senderName} onChange={set("senderName")} maxLength={60} placeholder="Your name or organisation" />
                <span className="text-[12px] font-normal text-muted">{f.senderName.trim() ? `Guests see “${f.senderName.trim()}${f.senderName.toLowerCase().includes("rezlify") ? "" : " via Rezlify"}”.` : "Left empty, guests see Rezlify."}</span>
              </label>
              <label className={label}>Replies go to
                <input className={input} type="email" value={f.replyTo} onChange={set("replyTo")} maxLength={160} placeholder="you@example.com" />
              </label>
            </div>
          )}
          {isEvent && !onePerPerson && (
            <label className={label}>Most tickets one person can book
              <select className={input} value={maxPerBooking} onChange={(e) => setMaxPerBooking(Number(e.target.value))}>
                {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n === 1 ? "1 (only themselves)" : n}</option>
                ))}
              </select>
            </label>
          )}
          {isEvent && !onePerPerson && maxPerBooking > 1 && (
            <div className="grid gap-3 rounded-[12px] border border-line p-3">
              <p className="m-0 text-sm font-semibold">For each extra person, collect their name and:</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {([["phone", "Phone number"], ["email", "Email"]] as const).map(([key, name]) => (
                  <label key={key} className={label}>{name}
                    <select className={input} value={groupFields[key]} onChange={(e) => setGroupFields({ ...groupFields, [key]: e.target.value as "off" | "optional" | "required" })}>
                      <option value="off">Don’t ask</option>
                      <option value="optional">Optional</option>
                      <option value="required">Required</option>
                    </select>
                  </label>
                ))}
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
                <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-500" checked={groupFields.questions} onChange={(e) => setGroupFields({ ...groupFields, questions: e.target.checked })} />
                <span>Ask my extra questions for each of them too</span>
              </label>
            </div>
          )}
          {(!isEvent || tickets.some((t) => t.priceNaira > 0)) && (
            <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-500" checked={onePerPerson} onChange={(e) => setOnePerPerson(e.target.checked)} />
              <span>
                {isEvent ? "One ticket per person" : "One response per person"}
                <span className="block text-[13px] font-normal text-muted">
                  {isEvent ? "The same email or phone number can’t pay twice. Free registrations are always one each." : "People are told apart by email or phone number, so the form asks for one of them."}
                </span>
              </span>
            </label>
          )}
          {!sendEmail && tickets.some((t) => t.priceNaira > 0) && <p className="m-0 text-[13px] font-bold">People who pay will get no email from you, so they must keep what they see on screen.</p>}
          {isEvent && (
            <div className="grid gap-2 rounded-[12px] border border-line p-3">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
                <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-500" checked={flyerOn} onChange={(e) => setFlyerOn(e.target.checked)} />
                <span>
                  Offer an “I will be attending” flyer
                  <span className="block text-[13px] font-normal text-muted">Guests add their photo and name, then share it.</span>
                </span>
              </label>
              {flyerOn && (
                <>
                  <label className={label}>Who can make one?
                    <select className={input} value={flyerWhen} onChange={(e) => setFlyerWhen(e.target.value as "after" | "both")}>
                      <option value="after">Offered after they register</option>
                      <option value="both">Anyone, registered or not</option>
                    </select>
                  </label>
                  <p className="m-0 text-[13px] text-muted">Save, then add your design in the “I will be attending” tab at the top. People who make a flyer without registering are listed there.</p>
                </>
              )}
            </div>
          )}
          <label className={label}>Thank-you message<textarea className={area} rows={3} maxLength={500} value={f.thanksMessage} onChange={set("thanksMessage")} placeholder={isEvent ? "We look forward to seeing you." : "Your response has been sent."} /></label>
          <label className={label}>Send them to a link (optional)<input type="url" inputMode="url" className={input} maxLength={500} value={f.redirectUrl} onChange={set("redirectUrl")} placeholder="https://" /></label>
          <label className={label}>Button text<input className={input} maxLength={40} value={f.redirectLabel} onChange={set("redirectLabel")} placeholder="Continue" /></label>
          <p className="m-0 text-[12px] text-muted">{isEvent ? "Guests see their ticket with this button on it. They are not moved away by themselves." : "They are taken there after 5 seconds, or sooner if they tap the button."} A WhatsApp group link works well.</p>
        </section>

        {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
        <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-line bg-card py-3">
          {linkBlocked && <p className="m-0 w-full text-[13px] font-bold text-red-600">{checked ? "Fix or clear the short link to save." : "Checking the short link…"}</p>}
          <button type="button" disabled={busy || linkBlocked} className={primary} onClick={() => void save(event.status === "open" ? undefined : "open")}>{event.status === "open" ? "Save changes" : "Publish"}</button>
          {event.status !== "open" && <button type="button" disabled={busy || linkBlocked} className={btn} onClick={() => void save()}>Save draft</button>}
          {event.status === "open" && <button type="button" disabled={busy || linkBlocked} className={btn} onClick={() => void save("closed")}>Close registration</button>}
          {event.status !== "draft" && <a className={btn} href={eventLink(event.slug)} target="_blank" rel="noopener">View page</a>}
          {event.registered === 0 && <button type="button" disabled={busy} className={cn(btn, "ml-auto text-red-600")} onClick={() => { if (window.confirm("Delete this for good?")) void removeEvent(event.id).then(onDeleted).catch((e) => setError(problem(e))); }}>Delete</button>}
        </div>
      </div>

      <aside aria-label="Preview" className="lg:sticky lg:top-6">
        <p className="m-0 mb-2 text-[13px] font-bold text-muted">Preview</p>
        <div className="max-h-[75vh] overflow-y-auto rounded-[20px] border border-line p-3" style={{ background: p.page, color: p.ink }}>
          <EventHero event={preview} action={<span className="flex h-12 items-center justify-center rounded-full text-sm font-extrabold" style={{ background: p.accent, color: p.onAccent }}>{isEvent ? "Get ticket" : "Send"}</span>} />
        </div>
      </aside>
    </div>
  );
}
