"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { naira } from "@/lib/bookings";
import { cn } from "@/lib/utils";

type Filter = "disputed" | "held";

type AdminBooking = {
  id: string;
  reference: string;
  status: string;
  trade: string;
  note: string;
  details: { key: string; label: string; value: string | number }[];
  photos: (string | null)[];
  artisan: { name: string | null; slug: string | null; owner: string | null; email: string | null };
  customer: { name: string | null; email: string | null };
  invoice: { items: { label: string; amount: number }[]; note: string | null; total: number; fee: number; held: number };
  paidAt: string | null;
  doneAt: string | null;
  dispute: { reason: string; description: string; openedAt: string | null } | null;
};

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

const field = "w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none";

/** Staff: problems reported on paid artisan bookings, and money currently held. */
export function BookingDisputes() {
  const [filter, setFilter] = useState<Filter>("disputed");
  const [rows, setRows] = useState<AdminBooking[] | null>(null);
  const [counts, setCounts] = useState({ disputed: 0, held: 0 });
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(
    async (p: number) => {
      setError("");
      if (p === 1) setRows(null);
      try {
        const res = await fetch(`/api/admin/bookings?status=${filter}${p > 1 ? `&page=${p}` : ""}`, { headers: { Accept: "application/json" }, cache: "no-store" });
        if (!res.ok) throw new Error();
        const body = (await res.json()) as { data: AdminBooking[]; meta: { page: number; lastPage: number; counts: { disputed: number; held: number } } };
        setRows((prev) => (p === 1 ? body.data : [...(prev ?? []), ...body.data]));
        setPage(body.meta.page);
        setLastPage(body.meta.lastPage);
        setCounts(body.meta.counts);
      } catch {
        setError("We couldn't load bookings. Please try again.");
        setRows((prev) => prev ?? []);
      }
    },
    [filter],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  function resolved(id: string, message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
    setRows((list) => list?.filter((b) => b.id !== id) ?? null);
    setCounts((c) => ({ ...c, disputed: Math.max(0, c.disputed - 1) }));
  }

  return (
    <div className="mt-6">
      <div className="flex gap-1.5">
        {(
          [
            ["disputed", "Problems reported"],
            ["held", "Money held"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold",
              filter === id ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3 hover:border-ink/30",
            )}
          >
            {label}
            <span className={cn("rounded-full px-1.5 text-xs", id === "disputed" && counts.disputed ? "bg-amber-500 text-ink" : filter === id ? "text-white/70" : "text-subtle")}>
              {counts[id]}
            </span>
          </button>
        ))}
      </div>
      {filter === "held" ? <p className="mt-2 text-xs text-muted">Paid bookings waiting for the job to be done or confirmed. Nothing to decide here unless something looks wrong.</p> : null}

      {notice ? <p className="mt-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-sm text-danger-600">{error}</p> : null}

      <div className="mt-5 max-w-3xl space-y-4">
        {rows === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {filter === "disputed" ? "No problems reported. 🎉" : "No money held right now."}
          </p>
        ) : (
          rows.map((b) => <DisputeCard key={b.id} booking={b} onResolved={resolved} />)
        )}
        {rows && page < lastPage ? (
          <button type="button" onClick={() => void load(page + 1)} className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold">
            Load more
          </button>
        ) : null}
      </div>
    </div>
  );
}

function DisputeCard({ booking: b, onResolved }: { booking: AdminBooking; onResolved: (id: string, message: string) => void }) {
  const [outcome, setOutcome] = useState<"refund" | "release" | "split" | "">("");
  const [refund, setRefund] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const maxSplit = b.invoice.total - b.invoice.fee;
  const refundNaira = Number(refund) || 0;
  const ready = outcome !== "" && note.trim().length >= 10 && (outcome !== "split" || (refundNaira > 0 && refundNaira < maxSplit));

  async function resolve() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/bookings/${b.id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ outcome, refund_naira: outcome === "split" ? refundNaira : undefined, note: note.trim() }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
      if (!res.ok) throw new Error(body.errors ? Object.values(body.errors)[0]?.[0] : body.message ?? "Something went wrong.");
      onResolved(b.id, `${b.reference}: ${body.message ?? "Done."}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      <header className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div>
          <p className="font-extrabold">
            {b.trade} · {b.reference}
          </p>
          <p className="mt-0.5 text-sm text-ink-3">
            Artisan:{" "}
            {b.artisan.slug ? (
              <Link href={`/shops/${b.artisan.slug}`} className="font-semibold hover:underline">
                {b.artisan.name}
              </Link>
            ) : (
              b.artisan.name
            )}{" "}
            <span className="text-muted">({b.artisan.owner} · {b.artisan.email})</span>
          </p>
          <p className="text-sm text-ink-3">
            Customer: <span className="font-semibold">{b.customer.name}</span> <span className="text-muted">({b.customer.email})</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {b.paidAt ? `Paid ${when.format(new Date(b.paidAt))}` : null}
            {b.doneAt ? ` · marked done ${when.format(new Date(b.doneAt))}` : " · not marked done"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">Held</p>
          <p className="text-xl font-extrabold tabular-nums">{naira(b.invoice.held)}</p>
        </div>
      </header>

      {b.dispute ? (
        <div className="mx-4 mb-4 rounded-xl bg-amber-100 px-3.5 py-3 text-sm text-amber-900 sm:mx-5">
          <p className="font-semibold">{b.dispute.reason}</p>
          <p className="mt-0.5 whitespace-pre-line">{b.dispute.description}</p>
          {b.dispute.openedAt ? <p className="mt-1 text-xs">Reported {when.format(new Date(b.dispute.openedAt))}</p> : null}
        </div>
      ) : null}

      <div className="grid gap-4 border-t border-line px-4 py-4 text-sm sm:grid-cols-2 sm:px-5">
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.1em] text-subtle">What was asked</p>
          {b.details.map((d) => (
            <p key={d.key}>
              <span className="text-muted">{d.label}: </span>
              {d.value}
            </p>
          ))}
          <p className="mt-1 whitespace-pre-line text-ink-3">{b.note}</p>
          {b.photos.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {b.photos.filter((u): u is string => !!u).map((u) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="relative block h-14 w-14 overflow-hidden rounded-lg bg-sand">
                  <Image src={u} alt="" fill sizes="56px" className="object-cover" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.1em] text-subtle">The price</p>
          {b.invoice.items.map((i, n) => (
            <p key={n} className="flex justify-between gap-3">
              <span className="text-ink-3">{i.label}</span>
              <span className="tabular-nums">{naira(i.amount)}</span>
            </p>
          ))}
          <p className="mt-1 flex justify-between gap-3 border-t border-line pt-1 font-bold">
            <span>Total</span>
            <span className="tabular-nums">{naira(b.invoice.total)}</span>
          </p>
          {b.invoice.note ? <p className="mt-1 text-xs text-muted">{b.invoice.note}</p> : null}
        </div>
      </div>

      {b.status === "disputed" ? (
        <div className="border-t border-line px-4 py-4 text-sm sm:px-5">
          <p className="font-semibold">Decision</p>
          <div className="mt-2 space-y-1.5">
            {(
              [
                ["refund", `Refund the customer in full (${naira(b.invoice.total)})`],
                ["release", `Pay the artisan (${naira(b.invoice.total - b.invoice.fee)} after the fee)`],
                ["split", "Split: refund part, pay the artisan the rest"],
              ] as const
            ).map(([id, label]) => (
              <label key={id} className="flex cursor-pointer items-center gap-2.5">
                <input type="radio" name={`outcome-${b.id}`} checked={outcome === id} onChange={() => setOutcome(id)} className="h-4 w-4 accent-[var(--color-ink)]" />
                {label}
              </label>
            ))}
          </div>
          {outcome === "split" ? (
            <label className="mt-3 block max-w-xs">
              <span className="mb-1.5 block text-xs text-muted">Refund to the customer (less than {naira(maxSplit)})</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">₦</span>
                <input value={refund} inputMode="numeric" onChange={(e) => setRefund(e.target.value.replace(/[^\d]/g, ""))} className={cn(field, "pl-7 tabular-nums")} />
              </div>
              {refundNaira > 0 && refundNaira < maxSplit ? (
                <span className="mt-1 block text-xs text-muted">The artisan gets {naira(maxSplit - refundNaira)}.</span>
              ) : null}
            </label>
          ) : null}
          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs text-muted">Explain the decision. Both sides see this.</span>
            <textarea rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className={field} />
          </label>
          {error ? <p className="mt-1.5 text-danger-600">{error}</p> : null}
          <button type="button" disabled={busy || !ready} onClick={() => void resolve()} className="mt-3 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Saving…" : "Confirm decision"}
          </button>
        </div>
      ) : null}
    </article>
  );
}
