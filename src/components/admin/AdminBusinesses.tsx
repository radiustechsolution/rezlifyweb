"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import { mapsLink, type ArtisanDetails, type BusinessKind, type BusinessSubscription, type ChangeItem } from "@/lib/business";
import { modeShort } from "@/lib/trades";
import { rootCategories } from "@/lib/mock/categories";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

type Status = "pending" | "active" | "rejected" | "suspended";
type Tab = Status | "renewals" | "services" | "changes";

type Business = {
  id: number;
  slug: string;
  name: string;
  status: Status;
  reason: string | null;
  description: string;
  categories: string[];
  kind: BusinessKind;
  artisan: ArtisanDetails | null;
  servicesStatus: "pending" | "active" | "rejected" | null;
  servicesReason: string | null;
  pendingChanges: { submittedAt: string | null; items: ChangeItem[] } | null;
  location: string;
  address: string;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  openingHours: string | null;
  cacNumber: string | null;
  hasCacDocument: boolean;
  cacVerified: boolean;
  photos: { id: number; url: string; isCover: boolean; isStorefront: boolean }[];
  owner: { id: string; name: string; email: string; joinedAt: string | null; isVerified: boolean; liveAds: number } | null;
  submittedAt: string | null;
  approvedAt: string | null;
  subscriptionEndsAt: string | null;
  subscription: BusinessSubscription | null;
};

const tabs: { id: Tab; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "renewals", label: "Payments to confirm" },
  { id: "services", label: "Services to check" },
  { id: "changes", label: "Changes to check" },
  { id: "active", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "suspended", label: "Suspended" },
];

/** Reasons we give most often, to save typing. */
const quickReasons = [
  "The storefront photo doesn't clearly show your shop. Please add a clear photo of the front of your shop with the signboard.",
  "The photos look like they're from the internet. Please add real photos you took of your shop.",
  "The address isn't clear enough for buyers to find you. Please add the full street address and a landmark.",
  "The CAC certificate is unclear or doesn't match your business name. Please upload a clear copy, or leave CAC empty.",
];

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });
const categoryName = (slug: string) => rootCategories.find((c) => c.slug === slug)?.name ?? slug;

async function act(id: number, action: string, body: object = {}) {
  const res = await fetch(`/api/admin/businesses/${id}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
  if (!res.ok) throw new Error(data.errors ? Object.values(data.errors)[0]?.[0] : data.message ?? "Something went wrong.");
  return data;
}

/** Staff: check business account requests (photos, address, CAC) and approve or reject them. */
export function AdminBusinesses() {
  const [status, setStatus] = useState<Tab>("pending");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState<Business[] | null>(null);
  const [counts, setCounts] = useState<Record<Tab, number>>({ pending: 0, renewals: 0, services: 0, changes: 0, active: 0, rejected: 0, suspended: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setRows(null);
    setError("");
    try {
      const params = new URLSearchParams({ status });
      if (term) params.set("q", term);
      const res = await fetch(`/api/admin/businesses?${params}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { data: Business[]; meta: { counts: Record<Tab, number> } };
      setRows(body.data);
      setCounts(body.meta.counts);
    } catch {
      setError("We couldn't load businesses. Please try again.");
      setRows([]);
    }
  }, [status, term]);

  useEffect(() => {
    void load();
  }, [load]);

  function done(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
    void load();
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStatus(t.id)}
            className={cn("relative -mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold", status === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-xs", (t.id === "pending" || t.id === "renewals" || t.id === "services" || t.id === "changes") && counts[t.id] ? "bg-amber-500 text-ink" : "text-subtle")}>
              {counts[t.id] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <form
        className="mt-4 flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTerm(q.trim());
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search business, address, owner name or email"
          className="h-11 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-sm focus:border-ink/40 focus:outline-none"
        />
        <button type="submit" className="h-11 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Search
        </button>
      </form>

      {notice ? <p className="mt-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-sm text-danger-600">{error}</p> : null}

      <div className="mt-5 space-y-5">
        {rows === null ? (
          <span className="skeleton block h-64 rounded-[20px]" />
        ) : rows.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {["pending", "renewals", "services", "changes"].includes(status) ? "Nothing waiting. All caught up." : "Nothing here."}
          </p>
        ) : (
          rows.map((b) => <BusinessCard key={b.id} b={b} onDone={done} />)
        )}
      </div>
    </div>
  );
}

const stateLabel: Record<BusinessSubscription["state"], { text: string; tone: string }> = {
  active: { text: "Up to date", tone: "bg-primary-soft text-brand-700" },
  ending: { text: "Ending soon", tone: "bg-amber-500/15 text-ink" },
  grace: { text: "Ended, in grace days", tone: "bg-amber-500/25 text-ink" },
  lapsed: { text: "Ads hidden", tone: "bg-danger-50 text-danger-600" },
};

/** Where an approved business is with its paid time, and any payment it says it made. */
function SubscriptionBox({ s }: { s: BusinessSubscription }) {
  const label = stateLabel[s.state];
  return (
    <div className="space-y-2 rounded-2xl border border-line p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", label.tone)}>{label.text}</span>
        <span className="text-xs text-muted">{s.isFreePeriod ? "Free period" : "Paid"}</span>
      </div>
      <p className="text-muted">
        {s.daysLeft >= 0 ? "Ends" : "Ended"} <b className="text-ink">{dateFmt.format(new Date(s.endsAt))}</b>
        {s.state === "grace" ? ` · ads hidden from ${dateFmt.format(new Date(s.graceEndsAt))}` : ""}
      </p>
      <p className="text-xs text-muted">
        Reference <span className="font-mono font-semibold text-ink">{s.renewal.reference}</span>
      </p>
      {s.pendingRequest ? (
        <div className="rounded-xl bg-amber-500/10 px-3 py-2.5">
          <p className="font-bold">Says they paid ₦{s.pendingRequest.amountNaira.toLocaleString("en-NG")}</p>
          <p className="text-xs text-muted">{timeAgo(s.pendingRequest.requestedAt)}</p>
          {s.pendingRequest.payerName ? <p className="mt-1 text-xs">From: {s.pendingRequest.payerName}</p> : null}
          {s.pendingRequest.note ? <p className="mt-1 text-xs text-ink-3">&ldquo;{s.pendingRequest.note}&rdquo;</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function BusinessCard({ b, onDone }: { b: Business; onDone: (message: string) => void }) {
  const [mode, setMode] = useState<"idle" | "reject" | "suspend" | "decline-renewal" | "services-reject" | "changes-reject">("idle");
  const [reason, setReason] = useState("");
  const [cacOk, setCacOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [big, setBig] = useState<string | null>(null);

  async function run(action: string, body: object = {}) {
    setBusy(true);
    setError("");
    try {
      const res = await act(b.id, action, body);
      onDone(res.message ?? "Saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const storefront = b.photos.find((p) => p.isStorefront);

  return (
    <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      {/* Photos: storefront first and big */}
      <div className="grid gap-1 bg-sand p-1 sm:grid-cols-[1.4fr_1fr]">
        {storefront ? (
          <button type="button" onClick={() => setBig(storefront.url)} className="relative aspect-[4/3] overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={storefront.url} alt="Storefront" className="h-full w-full object-cover" />
            <span className="absolute left-2 top-2 rounded-md bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">Storefront</span>
          </button>
        ) : null}
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-2">
          {b.photos
            .filter((p) => !p.isStorefront)
            .map((p) => (
              <button key={p.id} type="button" onClick={() => setBig(p.url)} className="relative aspect-square overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className="h-full w-full object-cover" />
                {p.isCover ? <span className="absolute left-1 top-1 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">Cover</span> : null}
              </button>
            ))}
        </div>
      </div>

      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold tracking-[-0.01em]">{b.name}</h2>
          <p className="mt-0.5 text-sm text-muted">
            {b.location}
            {b.submittedAt ? ` · sent ${timeAgo(b.submittedAt)}` : ""}
          </p>
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-3">{b.description}</p>
          {b.artisan ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">{b.servicesStatus === "active" ? "Services" : "Services, to check"}</span>
              {[b.artisan.trade, ...b.artisan.extraTrades].filter((t) => t !== null).map((t) => (
                <span key={t.slug} className="rounded-md bg-sand px-2 py-0.5 text-xs font-semibold text-ink">
                  {t.name}
                </span>
              ))}
              {b.artisan.modes.map((m) => (
                <span key={m} className="rounded-md bg-sand px-2 py-0.5 text-xs font-medium text-ink-3">
                  {m === "home" && b.artisan?.travelKm ? `${modeShort[m]} (up to ${b.artisan.travelKm} km)` : modeShort[m]}
                </span>
              ))}
              {b.artisan.yearsExperience !== null ? (
                <span className="rounded-md bg-sand px-2 py-0.5 text-xs font-medium text-ink-3">{b.artisan.yearsExperience} yrs experience</span>
              ) : null}
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {b.categories.map((c) => (
              <span key={c} className="rounded-md bg-sand px-2 py-0.5 text-xs font-medium text-ink-3">
                {categoryName(c)}
              </span>
            ))}
          </div>

          <dl className="mt-4 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-muted">Address</dt>
              <dd className="font-medium">
                {b.address}
                {b.landmark ? <span className="text-muted"> · {b.landmark}</span> : null}
              </dd>
              {b.latitude && b.longitude ? (
                <a href={mapsLink(b.latitude, b.longitude)} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline underline-offset-4">
                  See the pin in Google Maps
                </a>
              ) : (
                <span className="text-xs text-subtle">No map pin</span>
              )}
            </div>
            {b.openingHours ? (
              <div>
                <dt className="text-xs text-muted">Opening hours</dt>
                <dd className="font-medium">{b.openingHours}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-muted">CAC</dt>
              <dd className="font-medium">
                {b.cacNumber ?? "Not added"}
                {b.cacVerified ? <span className="ml-2 rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-bold text-brand-700">Checked</span> : null}
              </dd>
              {b.hasCacDocument ? (
                <a href={`/api/admin/businesses/${b.id}/cac-document`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline underline-offset-4">
                  Open the certificate
                </a>
              ) : null}
            </div>
          </dl>
        </div>

        <aside className="space-y-4">
          {b.owner ? (
            <div className="rounded-2xl border border-line p-4 text-sm">
              <p className="font-bold">{b.owner.name}</p>
              <p className="truncate text-muted">{b.owner.email}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <span className="rounded-lg bg-sand px-2 py-1.5">
                  Joined
                  <br />
                  <b className="text-ink">{b.owner.joinedAt ? dateFmt.format(new Date(b.owner.joinedAt)) : "?"}</b>
                </span>
                <span className="rounded-lg bg-sand px-2 py-1.5">
                  Live ads
                  <br />
                  <b className="text-ink">{b.owner.liveAds}</b>
                </span>
              </div>
              {b.owner.isVerified ? (
                <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> ID verified
                </p>
              ) : null}
            </div>
          ) : null}

          {b.status === "rejected" || b.status === "suspended" ? (
            <p className="rounded-2xl bg-sand px-4 py-3 text-sm">
              <span className="font-bold">{b.status === "rejected" ? "Rejected" : "Suspended"}:</span> {b.reason}
            </p>
          ) : null}
          {b.status === "active" && b.subscription ? <SubscriptionBox s={b.subscription} /> : null}

          {/* An approved business edited things we check first: old and new side by side */}
          {b.status === "active" && b.pendingChanges && mode === "idle" ? (
            <div className="space-y-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="text-sm font-bold">Changes to check</p>
              <ul className="space-y-2">
                {b.pendingChanges.items.map((item) => (
                  <li key={item.field} className="rounded-xl bg-card px-3 py-2 text-sm">
                    <p className="text-xs font-semibold text-muted">{item.label}</p>
                    {item.fromPhoto || item.toPhoto ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {item.fromPhoto ? <img src={item.fromPhoto} alt="Current" className="h-16 w-16 rounded-lg object-cover opacity-60" /> : null}
                        <span aria-hidden>→</span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {item.toPhoto ? <img src={item.toPhoto} alt="New" className="h-16 w-16 rounded-lg object-cover" /> : null}
                      </div>
                    ) : (
                      <p className="mt-0.5">
                        <span className="text-muted line-through">{item.from}</span> → <span className="font-semibold">{item.to}</span>
                      </p>
                    )}
                    {item.toPin ? (
                      <a href={mapsLink(item.toPin.lat, item.toPin.lng)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold underline underline-offset-4">
                        See the new pin
                      </a>
                    ) : null}
                    {item.field === "cac" && item.hasDocument ? (
                      <a href={`/api/admin/businesses/${b.id}/cac-document?pending=1`} target="_blank" rel="noopener noreferrer" className="block text-xs font-semibold underline underline-offset-4">
                        Open the new certificate
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
              <button type="button" disabled={busy} onClick={() => void run("changes-approve")} className="h-11 w-full rounded-[10px] bg-ink text-sm font-semibold text-white disabled:opacity-60">
                Approve changes
              </button>
              <button type="button" disabled={busy} onClick={() => setMode("changes-reject")} className="h-11 w-full rounded-[10px] border border-line-strong bg-card text-sm font-semibold text-danger-600">
                Reject changes
              </button>
            </div>
          ) : null}

          {/* An approved business added services: check them before it shows among artisans */}
          {b.status === "active" && b.servicesStatus === "pending" && mode === "idle" ? (
            <div className="space-y-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="text-sm font-bold">Wants to offer services</p>
              <p className="text-xs text-ink-3">
                Check the trades make sense for this business{b.owner && !b.owner.isVerified ? ". The owner's ID isn't verified yet" : ""}.
              </p>
              <button type="button" disabled={busy} onClick={() => void run("services-approve")} className="h-11 w-full rounded-[10px] bg-ink text-sm font-semibold text-white disabled:opacity-60">
                Approve services
              </button>
              <button type="button" disabled={busy} onClick={() => setMode("services-reject")} className="h-11 w-full rounded-[10px] border border-line-strong bg-card text-sm font-semibold text-danger-600">
                Reject services
              </button>
            </div>
          ) : null}

          {/* Payments: renew when the money is in the bank */}
          {b.status === "active" && b.subscription && mode === "idle" ? (
            <div className="space-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const s = b.subscription!;
                  const ok = window.confirm(
                    `Confirm you've received ₦${s.renewal.feeNaira.toLocaleString("en-NG")} from ${b.name}? This adds ${s.renewal.periodMonths} months.`,
                  );
                  if (ok) void run("renew");
                }}
                className="h-11 w-full rounded-[10px] bg-ink text-sm font-semibold text-white disabled:opacity-60"
              >
                {b.subscription.pendingRequest ? "Payment received: renew" : "Renew (payment received)"}
              </button>
              {b.subscription.pendingRequest ? (
                <button type="button" disabled={busy} onClick={() => setMode("decline-renewal")} className="h-11 w-full rounded-[10px] border border-line-strong text-sm font-semibold text-danger-600">
                  Can&apos;t find the payment
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Actions */}
          {b.status === "pending" && mode === "idle" ? (
            <div className="space-y-2">
              {b.hasCacDocument ? (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={cacOk} onChange={(e) => setCacOk(e.target.checked)} className="mt-1" />
                  <span>I checked the CAC certificate: give the &ldquo;CAC registered&rdquo; badge</span>
                </label>
              ) : null}
              <button type="button" disabled={busy} onClick={() => void run("approve", { cac_verified: cacOk })} className="h-11 w-full rounded-[10px] bg-ink text-sm font-semibold text-white disabled:opacity-60">
                Approve
              </button>
              <button type="button" disabled={busy} onClick={() => setMode("reject")} className="h-11 w-full rounded-[10px] border border-line-strong text-sm font-semibold text-danger-600">
                Reject
              </button>
            </div>
          ) : null}

          {b.status === "active" && mode === "idle" ? (
            <div className="space-y-2">
              <a href={`/shops/${b.slug}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center rounded-[10px] border border-line-strong text-sm font-semibold">
                View business page
              </a>
              {b.hasCacDocument ? (
                <button type="button" disabled={busy} onClick={() => void run("cac", { verified: !b.cacVerified })} className="h-11 w-full rounded-[10px] border border-line-strong text-sm font-semibold">
                  {b.cacVerified ? "Remove CAC badge" : "Give CAC badge"}
                </button>
              ) : null}
              <button type="button" disabled={busy} onClick={() => setMode("suspend")} className="h-11 w-full rounded-[10px] border border-line-strong text-sm font-semibold text-danger-600">
                Suspend
              </button>
            </div>
          ) : null}

          {b.status === "suspended" ? (
            <button type="button" disabled={busy} onClick={() => void run("reinstate")} className="h-11 w-full rounded-[10px] bg-ink text-sm font-semibold text-white disabled:opacity-60">
              Reinstate
            </button>
          ) : null}

          {mode !== "idle" ? (
            <div className="space-y-2">
              <p className="text-sm font-bold">
                {mode === "reject"
                  ? "Why can't we approve it?"
                  : mode === "suspend"
                    ? "Why suspend this business?"
                    : mode === "services-reject"
                      ? "Why can't we approve these services?"
                      : mode === "changes-reject"
                        ? "Why can't we approve these changes?"
                      : "Why can't we confirm the payment?"}
              </p>
              {mode === "reject" ? (
                <div className="flex flex-col gap-1.5">
                  {quickReasons.map((r) => (
                    <button key={r} type="button" onClick={() => setReason(r)} className="rounded-lg bg-sand px-2.5 py-1.5 text-left text-xs text-ink-3 hover:bg-line">
                      {r}
                    </button>
                  ))}
                </div>
              ) : null}
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="The owner will see this."
                className="w-full rounded-[10px] border border-line-strong bg-card px-3 py-2 text-sm focus:border-ink/40 focus:outline-none"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setMode("idle")} className="h-10 flex-1 rounded-[10px] border border-line-strong text-sm font-semibold">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(mode, { reason })}
                  className="h-10 flex-1 rounded-[10px] bg-danger-600 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {mode === "reject" ? "Reject" : mode === "suspend" ? "Suspend" : mode === "services-reject" ? "Reject services" : mode === "changes-reject" ? "Reject changes" : "Decline payment"}
                </button>
              </div>
            </div>
          ) : null}

          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </aside>
      </div>

      {big ? (
        <button type="button" onClick={() => setBig(null)} className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/80 p-4" aria-label="Close photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={big} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </button>
      ) : null}
    </article>
  );
}
