import type { CSSProperties } from "react";
import type { SeatPlan, Ticket } from "@/lib/events";
import { input, label } from "./ui";

const START: Record<"seats" | "tables", SeatPlan> = { seats: { section: "", rows: 10, perRow: 20 }, tables: { tables: 10, perTable: 8, first: 1, whole: false } };

export const wholeTable = (t: Ticket) => t.seating === "tables" && Boolean(t.seatPlan?.whole);
export const seatCount = (t: Ticket) => (t.seating === "seats" ? (t.seatPlan?.rows ?? 0) * (t.seatPlan?.perRow ?? 0) : (t.seatPlan?.tables ?? 0) * (t.seatPlan?.perTable ?? 0));

/** A few words about a ticket's seating, for the list guests choose from. */
export function seatNote(t: Ticket): string {
  const size = t.tableSize ?? (wholeTable(t) ? t.seatPlan?.perTable : 0);
  if (size) return `A whole table: ${size} seats`;
  return t.seating === "seats" ? "Numbered seat" : t.seating === "tables" ? "Seat at a table" : "";
}

/** What the server is told about a ticket's seating. */
export function seatingBody(t: Ticket, isEvent: boolean) {
  if (!isEvent || !t.seating) return { seating: "open" };
  const p = t.seatPlan ?? {};
  return {
    seating: t.seating,
    seat_plan: t.seating === "seats" ? { section: p.section?.trim() ?? "", rows: p.rows ?? 0, per_row: p.perRow ?? 0 } : { tables: p.tables ?? 0, per_table: p.perTable ?? 0, first: p.first || 1, whole: Boolean(p.whole) },
  };
}

/** The organiser's seating choice for one ticket. The boxes only show once seats or tables are picked. */
export function SeatingFields({ ticket, onChange }: { ticket: Ticket; onChange: (ticket: Ticket) => void }) {
  const mode = ticket.seating ?? null;
  const plan = ticket.seatPlan ?? {};
  const held = (ticket.registrationsCount ?? 0) > 0;
  const set = (change: Partial<SeatPlan>) => onChange({ ...ticket, seatPlan: { ...plan, ...change } });
  const number = (name: string, key: "rows" | "perRow" | "tables" | "perTable" | "first", most: number, fixed = false) => (
    <label className={label}>{name}<input type="number" min={1} max={most} inputMode="numeric" className={input} disabled={fixed} value={plan[key] || ""} onChange={(e) => set({ [key]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} /></label>
  );

  return (
    <div className="grid gap-3">
      <label className={label}>Seating
        <select className={input} disabled={held} value={mode ?? "open"} onChange={(e) => { const next = e.target.value === "open" ? null : (e.target.value as "seats" | "tables"); onChange({ ...ticket, seating: next, seatPlan: next ? START[next] : null }); }}>
          <option value="open">No seat numbers</option>
          <option value="seats">Numbered seats</option>
          <option value="tables">Tables</option>
        </select>
      </label>
      {mode && (
        <div className="grid gap-3 rounded-[12px] bg-sand p-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {mode === "seats" ? (
              <>
                <label className={label + " col-span-2 sm:col-span-1"}>Section (optional)<input className={input} disabled={held} maxLength={20} placeholder="A" value={plan.section ?? ""} onChange={(e) => set({ section: e.target.value })} /></label>
                {number("Rows", "rows", 500)}
                {number("Seats in a row", "perRow", 500, held)}
              </>
            ) : (
              <>
                {number("Tables", "tables", 5000)}
                {number("Seats at a table", "perTable", 50, held)}
                {number("First table number", "first", 100000, held)}
              </>
            )}
          </div>
          {mode === "tables" && (
            <label className="flex items-start gap-2.5 text-sm font-semibold">
              <input type="checkbox" className="mt-1" disabled={held} checked={Boolean(plan.whole)} onChange={(e) => set({ whole: e.target.checked })} />
              <span>Sell each table whole<span className="block text-[13px] font-normal text-muted">One payment for the table. Every seat gets its own ticket.</span></span>
            </label>
          )}
          <p className="m-0 text-[13px] text-muted">
            {held
              ? `People hold these tickets, so only the number of ${mode === "seats" ? "rows" : "tables"} can change.`
              : mode === "seats"
                ? "Each booking gets the next free seats, side by side when there is room."
                : "Each booking gets the next free table seats. If two ticket types share a hall, start their tables at different numbers."}
          </p>
        </div>
      )}
    </div>
  );
}

/** Names for the other seats at a table bought whole. All optional. */
export function TableGuests({ size, names, onChange, className, style }: { size: number; names: string[]; onChange: (names: string[]) => void; className: string; style: CSSProperties }) {
  return (
    <details className="rounded-[18px] border p-4" style={{ borderColor: style.borderColor }}>
      <summary className="cursor-pointer text-sm font-extrabold">Add your guests&apos; names (optional)</summary>
      <p className="mb-3 mt-2 text-[13px]">You get {size} tickets to pass on. A guest may be asked for ID, so a name on the ticket helps them get in.</p>
      <div className="grid gap-2">
        {Array.from({ length: size - 1 }, (_, i) => (
          <input key={i} aria-label={`Name of guest ${i + 2}`} placeholder={`Guest ${i + 2}`} maxLength={80} autoComplete="off" value={names[i] ?? ""} onChange={(e) => onChange(Array.from({ length: size - 1 }, (_, n) => (n === i ? e.target.value : names[n] ?? "")))} className={className} style={style} />
        ))}
      </div>
    </details>
  );
}
