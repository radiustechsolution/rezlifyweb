import { eventLink, type EventView } from "@/lib/events";
import type { Paint } from "./EventDesigns";

export const ID_NOTE = "Each person may be asked for a means of identification matching the name on their ticket, at the venue or when joining online.";

/** Names of the other people being registered or paid for. `most` is the organiser's limit for one booking, the booker included. */
export function OtherPeople({ names, onChange, paid, most, p }: { names: string[]; onChange: (names: string[]) => void; paid: boolean; most: number; p: Paint }) {
  return (
    <div className="grid gap-3">
      {names.map((name, i) => (
        <div key={i} className="grid gap-1.5">
          <label className="grid gap-1.5 text-sm font-bold">
            Person {i + 2}&apos;s full name
            <input required minLength={2} maxLength={80} autoComplete="off" value={name} onChange={(e) => onChange(names.map((n, j) => (j === i ? e.target.value : n)))} className="w-full rounded-[14px] border bg-transparent px-4 py-3.5 text-[16px]" style={{ borderColor: p.line, color: p.ink }} />
          </label>
          <button type="button" aria-label={`Remove person ${i + 2}`} className="justify-self-end text-[13px] font-bold underline" onClick={() => onChange(names.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      {names.length < most - 1 && (
        <button type="button" className="h-12 rounded-full border-2 border-dashed text-sm font-bold" style={{ borderColor: p.line }} onClick={() => onChange([...names, ""])}>
          + {paid ? "Buy for another person" : "Register another person"}
        </button>
      )}
      {names.length > 0 && <p className="m-0 text-[13px] font-semibold">{ID_NOTE}</p>}
    </div>
  );
}

/** The tickets the booker passes on. */
export function OtherTickets({ event, others, p }: { event: EventView; others: { name: string; code: string }[]; p: Paint }) {
  const link = (code: string) => `${eventLink(event.slug)}?t=${code}`;
  return (
    <div className="grid gap-3 rounded-[18px] border p-5" style={{ borderColor: p.line }}>
      <h2 className="m-0 text-[16px] font-extrabold">Tickets for the others</h2>
      <p className="m-0 text-[13px]" style={{ color: p.soft }}>Send each person theirs.</p>
      {others.map((o) => (
        <div key={o.code} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: p.line }}>
          <span className="min-w-0 flex-1 break-words text-[15px] font-bold">{o.name}</span>
          <a href={link(o.code)} className="rounded-full border px-4 py-2 text-[13px] font-bold no-underline" style={{ borderColor: p.line }}>Open</a>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${o.name}, here is your ticket for ${event.title}: ${link(o.code)}`)}`} target="_blank" rel="noopener" className="rounded-full px-4 py-2 text-[13px] font-bold no-underline" style={{ background: p.accent, color: p.onAccent }}>WhatsApp</a>
        </div>
      ))}
    </div>
  );
}
