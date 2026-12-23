"use client";

import { useEffect, useState } from "react";
import { fetchFlyerGuests, type FlyerGuest, type OwnerEvent } from "@/lib/events";
import { cn } from "@/lib/utils";
import { btn, card, problem } from "./ui";

/** Keeps a spreadsheet from treating a guest's typing as a formula. */
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) && !/^\+\d+$/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

/** Who made an "I will be attending" flyer without registering. */
export function FlyerGuests({ event }: { event: OwnerEvent }) {
  const [list, setList] = useState<{ total: number; data: FlyerGuest[] } | null>(null);
  const [all, setAll] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetchFlyerGuests(event.id)
      .then((r) => live && setList(r))
      .catch((e) => live && setError(problem(e)));
    return () => {
      live = false;
    };
  }, [event.id]);

  function download() {
    if (!list) return;
    const rows = [["Name", "Phone", "Email", "Date"], ...list.data.map((g) => [g.name, g.phone ?? "", g.email ?? "", g.createdAt.slice(0, 10)])];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    link.download = `${event.slug}-flyer-guests.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  return (
    <section className={cn(card, "grid gap-3")}>
      <h2 className="m-0 text-[15px] font-extrabold">People who made a flyer{list ? ` (${list.total})` : ""}</h2>
      <p className="m-0 text-[13px] text-muted">{event.kind === "flyer" ? "Their name, and phone or email if they gave one." : "Those who haven’t registered. Registered guests are under Guests."}</p>
      {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
      {list && list.data.length === 0 && <p className="m-0 text-[13px] text-muted">Nobody yet.</p>}
      {list && list.data.length > 0 && (
        <>
          <ul className="m-0 grid list-none divide-y divide-line p-0">
            {list.data.slice(0, all ? undefined : 8).map((g, i) => (
              <li key={i} className="py-2 text-sm">
                <span className="block break-words font-bold">{g.name}</span>
                <span className="block break-words text-[13px] text-muted">{g.phone ?? g.email ?? "No phone or email"}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {list.data.length > 8 && <button type="button" className={btn} onClick={() => setAll(!all)}>{all ? "Show fewer" : "Show all"}</button>}
            <button type="button" className={btn} onClick={download}>Download list</button>
          </div>
        </>
      )}
    </section>
  );
}
