"use client";

import { useEffect, useState } from "react";
import { PrayerForm } from "./PrayerForm";
import { amountOf, FEES, isGone, kindOf, naira, totalLabel, totalOf, type HomeRow } from "./home-rows";

const KINDS = [
  { key: "rent", label: "Rent" },
  { key: "buy", label: "Buy" },
  { key: "short", label: "Short let" },
] as const;
const BUDGETS = [300_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 20_000_000, 50_000_000];

/** Rent, Buy or Short let, an area and a total budget. It takes the visitor to the homes with those chosen. */
export function HomeFinder({ action, areas }: { action: string; areas: string[] }) {
  const [kind, setKind] = useState<string>("rent");
  const [area, setArea] = useState("");
  const [max, setMax] = useState("");

  function go(e: React.FormEvent) {
    e.preventDefault();
    const [path, hash] = action.split("#");
    const q = new URLSearchParams({ for: kind, ...(area && { area }), ...(max && { max }) });
    window.location.assign(`${path}${path.includes("?") ? "&" : "?"}${q}${hash ? `#${hash}` : ""}`);
  }

  return (
    <form onSubmit={go} className="hm-finder">
      <div role="group" aria-label="What are you looking for?" className="hm-kinds">
        {KINDS.map((k) => (
          <button key={k.key} type="button" aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>
            {k.label}
          </button>
        ))}
      </div>
      <label>
        <span>Area</span>
        <select value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Any area</option>
          {areas.map((a) => <option key={a}>{a}</option>)}
        </select>
      </label>
      <label>
        <span>Total budget</span>
        <select value={max} onChange={(e) => setMax(e.target.value)}>
          <option value="">Any amount</option>
          {BUDGETS.map((b) => <option key={b} value={b}>Up to {naira(b)}</option>)}
        </select>
      </label>
      <button type="submit" className="hm-go">Show homes</button>
    </form>
  );
}

/** The homes as cards, each with what it costs to move in. Choices made in the finder narrow them. */
export function HomeCards({ homes, book }: { homes: HomeRow[]; book: string }) {
  const [pick, setPick] = useState<{ kind: string; area: string; max: number } | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const chosen = { kind: q.get("for") ?? "", area: q.get("area") ?? "", max: Number(q.get("max")) || 0 };
    if (chosen.kind || chosen.area || chosen.max) setPick(chosen);
  }, []);

  const shown = homes.filter((h) => {
    if (!pick) return true;
    if (pick.kind && kindOf(h) !== pick.kind) return false;
    if (pick.area && !(h.place ?? "").toLowerCase().includes(pick.area.toLowerCase())) return false;
    if (pick.max) {
      const cost = totalOf(h).total ?? amountOf(h.price);
      if (cost !== null && cost > pick.max) return false;
    }
    return true;
  });
  const withHome = (name: string) => {
    const [path, hash] = book.split("#");
    return `${path}${path.includes("?") ? "&" : "?"}home=${encodeURIComponent(name)}${hash ? `#${hash}` : ""}`;
  };

  return (
    <>
      {pick && (
        <p className="hm-picked" role="status">
          {shown.length === 1 ? "1 home matches" : `${shown.length} homes match`}
          {pick.area ? ` in ${pick.area}` : ""}.{" "}
          <button type="button" onClick={() => setPick(null)}>Show all</button>
        </p>
      )}
      <div className="hm-grid">
        {shown.map((h, i) => (
          <article key={`${h.name}${i}`} className="hm-card an-rv">
            <div className={`hm-photo${isGone(h) ? " gone" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {h.photo ? <img src={h.photo} alt={h.name ?? ""} loading="lazy" /> : <span>Photo</span>}
              {h.status && <b>{h.status}</b>}
            </div>
            <div className="hm-body">
              {h.price && <strong className="hm-price">{h.price}</strong>}
              <h3>{h.name}</h3>
              <p>{[h.place, ...(h.details ?? "").split(",").map((d) => d.trim())].filter(Boolean).join(" · ")}</p>
              <div className="hm-total">
                <span>{totalLabel(h)}</span>
                <strong>{totalOf(h).words}</strong>
              </div>
              {!isGone(h) && <a href={withHome(h.name ?? "")} className="hm-outline">Book a viewing</a>}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/** Pick a home and see every fee, one line each, with the total. */
export function MoveInCost({ homes }: { homes: HomeRow[] }) {
  const [at, setAt] = useState(0);
  const h = homes[Math.min(at, homes.length - 1)];
  const lines = [
    { label: kindOf(h) === "rent" ? "Rent" : "Price", value: h.price },
    ...FEES.map((f) => ({ label: f.label, value: h[f.key] })),
  ];
  return (
    <>
      <div className="hm-choices" role="group" aria-label="Choose a home">
        {homes.slice(0, 6).map((x, i) => (
          <button key={`${x.name}${i}`} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.photo ? <img src={x.photo} alt="" /> : <i aria-hidden="true" />}
            <span>{[x.name, x.place].filter(Boolean).join(", ")}</span>
          </button>
        ))}
      </div>
      <dl className="hm-bill" aria-live="polite">
        {lines.map((l) => {
          const n = amountOf(l.value);
          return (
            <div key={l.label}>
              <dt>{l.label}</dt>
              <dd>{n !== null && l.label !== "Rent" && l.label !== "Price" ? naira(n) : l.value?.trim() || "Ask us"}</dd>
            </div>
          );
        })}
        <div className="hm-sum">
          <dt>{kindOf(h) === "rent" ? "Total to move in" : "Total with fees"}</dt>
          <dd>{totalOf(h).words}</dd>
        </div>
      </dl>
    </>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A day and a time to view a home, then the visitor's name and number. The agent gets it under Enquiries. */
export function ViewingPicker({ site, enabled, times, buttonLabel, thanks, note }: { site: string; enabled: boolean; times: string[]; buttonLabel: string; thanks: string; note: string }) {
  const [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const [time, setTime] = useState(times[0] ?? "");

  // Worked out in the browser, so the days follow the visitor's own today.
  useEffect(() => {
    const next: string[] = [];
    const d = new Date();
    while (next.length < 8) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0) next.push(`${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`);
    }
    setDays(next);
    setDay(next[0]);
  }, []);

  const chosen = [day, time].filter(Boolean).join(", ");
  return (
    <div className="hm-viewing">
      <span className="hm-label">Choose a day</span>
      <div className="hm-days" role="group" aria-label="Choose a day">
        {days.map((d) => (
          <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(d)}>
            <span>{d.split(" ")[0]}</span>
            <strong>{d.split(" ").slice(1).join(" ")}</strong>
          </button>
        ))}
      </div>
      <span className="hm-label">Time</span>
      <div className="hm-times" role="group" aria-label="Choose a time">
        {times.map((t) => (
          <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)}>
            {t}
          </button>
        ))}
      </div>
      <PrayerForm site={site} enabled={enabled} buttonLabel={chosen ? `${buttonLabel} for ${chosen}` : buttonLabel} thanks={thanks} note={note} service="Viewing request" messagePlaceholder="Which home? (optional)" messageRequired={false} prefillParam="home" lead={chosen ? `Viewing on ${chosen}` : undefined} />
    </div>
  );
}
