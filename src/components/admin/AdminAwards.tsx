"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Star, Trophy } from "@/components/artisans/Star";
import { cn } from "@/lib/utils";

type GiftStatus = "waiting" | "sent" | "skipped";
type Level = "nigeria" | "state" | "town";

type Award = {
  id: number;
  title: string;
  trade: string;
  level: Level;
  place: string;
  periodLabel: string;
  stars: number;
  artisan: { name: string | null; slug: string | null; where: string; address: string | null; owner: string | null; email: string | null; phone: string | null };
  gift: { status: GiftStatus; note: string | null; at: string | null; by: string | null };
};

type Period = { period: string; kind: "month" | "year"; label: string; winners: number; waiting: number };

const levelLabel: Record<Level, string> = { nigeria: "Nigeria", state: "State", town: "Town" };
const levelTone: Record<Level, string> = {
  nigeria: "bg-[#FFF3C4] text-[#7A5A00]",
  state: "bg-[#EEF1F3] text-[#4A545C]",
  town: "bg-[#F8E6D5] text-[#7A4A1C]",
};
const giftLabel: Record<GiftStatus, string> = { waiting: "Gift to decide", sent: "Gift sent", skipped: "No gift" };
const day = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

const field = "w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none";

/** Staff: who won each month and year, and the gifts sent to them. */
export function AdminAwards() {
  const [period, setPeriod] = useState("");
  const [level, setLevel] = useState<Level | "">("");
  const [gift, setGift] = useState<GiftStatus | "">("");
  const [rows, setRows] = useState<Award[] | null>(null);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setRows(null);
    setError("");
    try {
      const q = new URLSearchParams();
      if (period) q.set("period", period);
      if (level) q.set("level", level);
      if (gift) q.set("gift", gift);
      const res = await fetch(`/api/admin/awards?${q}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { data: Award[]; meta: { period: string | null; periods: Period[] } };
      setRows(body.data);
      setPeriods(body.meta.periods);
      if (!period && body.meta.period) setPeriod(body.meta.period);
    } catch {
      setError("We couldn't load the winners. Please try again.");
      setRows([]);
    }
  }, [period, level, gift]);

  useEffect(() => {
    void load();
  }, [load]);

  function saved(updated: Award) {
    setRows((list) => list?.map((a) => (a.id === updated.id ? updated : a)) ?? null);
    setPeriods((list) =>
      list.map((p) => (p.period === period ? { ...p, waiting: Math.max(0, p.waiting + (updated.gift.status === "waiting" ? 1 : -1)) } : p)),
    );
  }

  const current = periods.find((p) => p.period === period);

  return (
    <div className="mt-6 max-w-4xl">
      {periods.length ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block sm:w-56">
            <span className="mb-1.5 block text-xs font-semibold text-muted">Month or year</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value)} className={field}>
              {periods.map((p) => (
                <option key={p.period} value={p.period}>
                  {p.kind === "year" ? `Year ${p.label}` : p.label} · {p.winners} winner{p.winners === 1 ? "" : "s"}
                  {p.waiting ? ` · ${p.waiting} to decide` : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {(["", "nigeria", "state", "town"] as const).map((l) => (
              <button
                key={l || "all"}
                type="button"
                onClick={() => setLevel(l)}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-semibold",
                  level === l ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3 hover:border-ink/30",
                )}
              >
                {l ? levelLabel[l] : "All"}
              </button>
            ))}
            <span className="mx-1 self-center text-line-strong" aria-hidden>
              |
            </span>
            {(["", "waiting", "sent", "skipped"] as const).map((g) => (
              <button
                key={g || "any"}
                type="button"
                onClick={() => setGift(g)}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-semibold",
                  gift === g ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3 hover:border-ink/30",
                )}
              >
                {g ? giftLabel[g] : "Any gift"}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {current ? (
        <p className="mt-3 text-sm text-muted">
          {current.winners} winner{current.winners === 1 ? "" : "s"} for {current.label}
          {current.waiting ? `, ${current.waiting} still to decide a gift for` : ", every gift decided"}.
        </p>
      ) : null}
      {error ? <p className="mt-4 text-sm text-danger-600">{error}</p> : null}

      <div className="mt-5 space-y-3">
        {rows === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {periods.length
              ? "No winners match these filters."
              : "No winners yet. They're chosen just after midnight on the 1st of each month, from the month before."}
          </div>
        ) : (
          rows.map((a) => <AwardCard key={a.id} award={a} onSaved={saved} />)
        )}
      </div>
    </div>
  );
}

function AwardCard({ award: a, onSaved }: { award: Award; onSaved: (a: Award) => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(status: GiftStatus) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/awards/${a.id}/gift`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status, note: note.trim() || undefined }),
      });
      const body = (await res.json().catch(() => ({}))) as { data?: Award; message?: string; errors?: Record<string, string[]> };
      if (!res.ok || !body.data) throw new Error(body.errors ? Object.values(body.errors)[0]?.[0] : body.message ?? "Something went wrong.");
      setOpen(false);
      setNote("");
      onSaved(body.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold", levelTone[a.level])}>
              <Trophy className="h-3 w-3" />
              {levelLabel[a.level]}
            </span>
            <p className="font-extrabold">{a.title}</p>
          </div>
          <p className="mt-1 text-sm">
            {a.artisan.slug ? (
              <Link href={`/shops/${a.artisan.slug}`} className="font-semibold hover:underline">
                {a.artisan.name}
              </Link>
            ) : (
              <span className="font-semibold">{a.artisan.name}</span>
            )}
            <span className="text-muted"> · {a.artisan.where}</span>
          </p>
          <p className="text-xs text-muted">
            {a.artisan.owner} · {a.artisan.email}
            {a.artisan.phone ? ` · ${a.artisan.phone}` : ""}
          </p>
          {a.artisan.address ? <p className="text-xs text-muted">{a.artisan.address}</p> : null}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF3C4] px-2.5 py-1 text-sm font-extrabold tabular-nums text-[#7A5A00]">
          <Star className="h-3.5 w-3.5" />
          {a.stars}
        </span>
      </div>

      <div className="mt-3 border-t border-line pt-3 text-sm">
        {open ? (
          <div>
            <label className="block">
              <span className="mb-1.5 block text-xs text-muted">What did you send? (needed for "Gift sent")</span>
              <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g. ₦10,000 airtime and a certificate" className={field} />
            </label>
            {error ? <p className="mt-1.5 text-danger-600">{error}</p> : null}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={busy || note.trim().length < 3} onClick={() => void save("sent")} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 font-semibold text-white disabled:opacity-60">
                {busy ? "Saving…" : "Gift sent"}
              </button>
              <button type="button" disabled={busy} onClick={() => void save("skipped")} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-4 font-semibold disabled:opacity-60">
                No gift this time
              </button>
              <button type="button" onClick={() => setOpen(false)} className="px-2 font-semibold text-muted hover:text-ink">
                Back
              </button>
            </div>
          </div>
        ) : a.gift.status === "waiting" ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">Gift to decide</span>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 font-semibold text-white">
              Record gift
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              <span className={cn("mr-2 rounded-full px-2.5 py-0.5 text-xs font-bold", a.gift.status === "sent" ? "bg-primary-soft text-brand-700" : "bg-sand text-muted")}>
                {giftLabel[a.gift.status]}
              </span>
              {a.gift.note ? <span className="text-ink-3">{a.gift.note}</span> : null}
              <span className="text-xs text-muted">
                {a.gift.by ? ` · ${a.gift.by}` : ""}
                {a.gift.at ? `, ${day.format(new Date(a.gift.at))}` : ""}
              </span>
            </p>
            <button type="button" disabled={busy} onClick={() => void save("waiting")} className="text-xs font-semibold text-muted hover:text-ink">
              Undo
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
