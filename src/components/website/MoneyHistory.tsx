"use client";

import { useEffect, useState } from "react";
import { call } from "@/lib/site-builder";

type Row = {
  kind: "sale" | "charge" | "payout";
  source: string;
  title: string | null;
  party: string | null;
  gross: number;
  fees: number;
  amount: number;
  status: string;
  at: string | null;
};
type Page = {
  data: Row[];
  meta: { currentPage: number; lastPage: number; total: number; totals: { moneyIn: number; sentToBank: number; paidToRezlify: number } };
};

const KINDS = [
  ["", "All"],
  ["sale", "Money in"],
  ["payout", "Sent to your bank"],
  ["charge", "Paid to Rezlify"],
] as const;
const SOURCES: Record<string, string> = {
  website: "Website orders",
  book: "Book sales",
  event: "Events and forms",
  publishing: "Book publishing",
  photos: "Photo gallery",
  website_fee: "Website fee",
  flyer: "Rezlify mark removal",
  ai: "Extra AI tries",
};
const STATUS: Record<string, string> = { paid: "", sent: "Sent", sending: "Sending", failed: "Will retry", refunded: "Refunded", refund_due: "Being refunded" };

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: kobo % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const when = (iso: string | null) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
};

const field = "h-10 min-w-0 rounded-[10px] border border-line-strong bg-card px-3 text-sm text-ink";

/** Every naira in and out: what customers paid you, what was sent to your bank, and what you paid Rezlify. */
export function MoneyHistory() {
  const [kind, setKind] = useState("");
  const [source, setSource] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState<{ query: string; page: Page } | null>(null);
  const [failed, setFailed] = useState("");

  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);
  if (source) params.set("source", source);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();

  useEffect(() => {
    let alive = true;
    call<Page>(`/api/me/money${query ? `?${query}` : ""}`)
      .then((r) => alive && (setLoaded({ query, page: r }), setFailed("")))
      .catch(() => alive && setFailed(query));
    return () => {
      alive = false;
    };
  }, [query]);

  const current = loaded?.query === query ? loaded.page : null;
  const error = !current && failed === query && loaded?.query !== query;
  const filtered = Boolean(kind || source || from || to);

  function change(set: (v: string) => void, value: string) {
    set(value);
    setPage(1);
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-extrabold">Transaction history</h2>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {KINDS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => change(setKind, value)}
            aria-pressed={kind === value}
            className={`h-9 rounded-full border px-3.5 text-sm font-semibold ${kind === value ? "border-brand-500 bg-brand-500/10 text-ink" : "border-line text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <select aria-label="Where it came from" value={source} onChange={(e) => change(setSource, e.target.value)} className={`${field} col-span-2 sm:col-span-1`}>
          <option value="">Everything</option>
          {Object.entries(SOURCES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <label className="flex min-w-0 items-center gap-2 text-sm text-muted">
          From
          <input type="date" value={from} max={to || undefined} onChange={(e) => change(setFrom, e.target.value)} className={`${field} w-full`} />
        </label>
        <label className="flex min-w-0 items-center gap-2 text-sm text-muted">
          To
          <input type="date" value={to} min={from || undefined} onChange={(e) => change(setTo, e.target.value)} className={`${field} w-full`} />
        </label>
      </div>

      {current && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1.5"><dt className="text-muted">Money in</dt><dd className="font-bold">{naira(current.meta.totals.moneyIn)}</dd></div>
          <div className="flex gap-1.5"><dt className="text-muted">Sent to your bank</dt><dd className="font-bold">{naira(current.meta.totals.sentToBank)}</dd></div>
          <div className="flex gap-1.5"><dt className="text-muted">Paid to Rezlify</dt><dd className="font-bold">{naira(current.meta.totals.paidToRezlify)}</dd></div>
        </dl>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-red-600">We couldn’t load your transactions. Please try again.</p>}
      {!current && !error && <p className="mt-3 text-sm text-muted">Loading…</p>}

      {current && current.data.length === 0 && (
        <p className="mt-3 rounded-[12px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">{filtered ? "Nothing matches these filters." : "No transactions yet."}</p>
      )}

      {current && current.data.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-[16px] border border-line bg-card">
          {current.data.map((r, i) => (
            <li key={i} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
              <span className="min-w-0">
                <span className="block truncate font-bold">{r.title ?? SOURCES[r.source] ?? "Payment"}</span>
                <span className="block text-[13px] text-muted">
                  {r.kind === "payout" ? "To your bank" : r.kind === "charge" ? "You paid Rezlify" : r.party || SOURCES[r.source]} · {SOURCES[r.source]}
                </span>
                <span className="block text-[13px] text-muted">{when(r.at)}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className={`block font-bold ${r.kind === "sale" && r.status === "paid" ? "text-brand-500" : "text-ink"}`}>
                  {r.kind === "sale" ? "+" : "−"}
                  {naira(r.amount)}
                </span>
                {r.fees > 0 && <span className="block text-[13px] text-muted">{naira(r.gross)} less {naira(r.fees)} fees</span>}
                {STATUS[r.status] && <span className="block text-[13px] text-muted">{STATUS[r.status]}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {current && current.meta.lastPage > 1 && (
        <div className="mt-3 flex items-center justify-between text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="h-10 rounded-[10px] border border-line-strong px-4 font-semibold disabled:opacity-40">Previous</button>
          <span className="text-muted">Page {current.meta.currentPage} of {current.meta.lastPage}</span>
          <button type="button" disabled={page >= current.meta.lastPage} onClick={() => setPage(page + 1)} className="h-10 rounded-[10px] border border-line-strong px-4 font-semibold disabled:opacity-40">Next</button>
        </div>
      )}
    </section>
  );
}
