import type { ReactNode } from "react";
import { eventLink, type EventView, type GroupFields, type OtherPerson } from "@/lib/events";
import type { Paint } from "./EventDesigns";

export const ID_NOTE = "Each person may be asked for a means of identification matching the name on their ticket, at the venue or when joining online.";

/**
 * The other people being registered or paid for. `most` is the organiser's limit for one booking, the booker included.
 * `questions` draws the organiser's own questions for one person, when they are wanted.
 */
export function OtherPeople({ people, onChange, paid, most, fields, questions, p }: { people: OtherPerson[]; onChange: (people: OtherPerson[]) => void; paid: boolean; most: number; fields: GroupFields; questions: (person: OtherPerson, index: number, change: (person: OtherPerson) => void) => ReactNode; p: Paint }) {
  const label = "grid gap-1.5 text-sm font-bold";
  const box = "w-full rounded-[14px] border bg-transparent px-4 py-3.5 text-[16px]";
  const style = { borderColor: p.line, color: p.ink };

  return (
    <div className="grid gap-3">
      {people.map((person, i) => {
        const change = (next: OtherPerson) => onChange(people.map((x, j) => (j === i ? next : x)));
        return (
          <fieldset key={i} className="m-0 grid gap-3 rounded-[18px] border p-4" style={{ borderColor: p.line }}>
            <legend className="px-1 text-sm font-extrabold">Person {i + 2}</legend>
            <label className={label}>Full name<input required minLength={2} maxLength={80} autoComplete="off" value={person.name} onChange={(e) => change({ ...person, name: e.target.value })} className={box} style={style} /></label>
            {fields.phone !== "off" && <label className={label}>{fields.phone === "required" ? "Phone number" : "Phone number (optional)"}<input type="tel" inputMode="tel" autoComplete="off" required={fields.phone === "required"} value={person.phone} onChange={(e) => change({ ...person, phone: e.target.value })} className={box} style={style} /></label>}
            {fields.email !== "off" && <label className={label}>{fields.email === "required" ? "Email" : "Email (optional)"}<input type="email" autoComplete="off" required={fields.email === "required"} value={person.email} onChange={(e) => change({ ...person, email: e.target.value })} className={box} style={style} /></label>}
            {fields.questions && questions(person, i, change)}
            <button type="button" aria-label={`Remove person ${i + 2}`} className="justify-self-end text-[13px] font-bold underline" onClick={() => onChange(people.filter((_, j) => j !== i))}>Remove</button>
          </fieldset>
        );
      })}
      {people.length < most - 1 && (
        <button type="button" className="h-12 rounded-full border-2 border-dashed text-sm font-bold" style={{ borderColor: p.line }} onClick={() => onChange([...people, { name: "", email: "", phone: "", answers: {} }])}>
          + {paid ? "Buy for another person" : "Register another person"}
        </button>
      )}
      {people.length > 0 && <p className="m-0 text-[13px] font-semibold">{ID_NOTE}</p>}
    </div>
  );
}

/** The tickets the booker passes on. */
export function OtherTickets({ event, others, p }: { event: EventView; others: { name: string; code: string; seat?: string | null }[]; p: Paint }) {
  const link = (code: string) => `${eventLink(event.slug)}?t=${code}`;
  return (
    <div className="grid gap-3 rounded-[18px] border p-5" style={{ borderColor: p.line }}>
      <h2 className="m-0 text-[16px] font-extrabold">Tickets for the others</h2>
      <p className="m-0 text-[13px]" style={{ color: p.soft }}>Send each person theirs.</p>
      {others.map((o) => (
        <div key={o.code} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: p.line }}>
          <span className="min-w-0 flex-1 break-words text-[15px] font-bold">{o.name}{o.seat && <span className="block text-[13px] font-normal" style={{ color: p.soft }}>{o.seat}</span>}</span>
          <a href={link(o.code)} className="rounded-full border px-4 py-2 text-[13px] font-bold no-underline" style={{ borderColor: p.line }}>Open</a>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${o.name}, here is your ticket for ${event.title}${o.seat ? ` (${o.seat})` : ""}: ${link(o.code)}`)}`} target="_blank" rel="noopener" className="rounded-full px-4 py-2 text-[13px] font-bold no-underline" style={{ background: p.accent, color: p.onAccent }}>WhatsApp</a>
        </div>
      ))}
    </div>
  );
}
