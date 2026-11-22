"use client";

import { SafeImage } from "@/components/ui/SafeImage";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import { BookingMoney } from "@/components/bookings/BookingMoney";
import { BookingReview } from "@/components/bookings/BookingReview";
import { meetLabel, statusLabel, whenLabel, type Booking } from "@/lib/bookings";
import { isArtisan, useSession, useSessionStatus } from "@/lib/session";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

type Side = "mine" | "requests";
type RequestTab = "new" | "upcoming" | "past";

const requestTabs: { id: RequestTab; label: string }[] = [
  { id: "new", label: "New" },
  { id: "upcoming", label: "Active" },
  { id: "past", label: "Past" },
];

async function act(id: string, action: "accept" | "decline" | "cancel", body: object) {
  const res = await fetch(`/api/bookings/${id}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { data?: Booking; message?: string; errors?: Record<string, string[]> };
  if (!res.ok || !data.data) throw new Error(data.errors ? Object.values(data.errors)[0]?.[0] : data.message ?? "Something went wrong.");
  return data.data;
}

/** "Answer within 31 hours" / "Answer within 40 minutes". */
function timeLeft(iso: string): string {
  const minutes = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000));
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.round(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

/**
 * Bookings in one place. Customers see the requests they sent. Artisans also get "Requests":
 * new ones to accept or decline, active ones (accepted, priced, paid) and past ones.
 * The price, payment and payout steps live in BookingMoney.
 */
export function AccountBookings() {
  const session = useSessionStatus();
  const user = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const artisan = isArtisan(user);
  const side: Side = artisan && params.get("tab") !== "mine" ? "requests" : "mine";

  const [tab, setTab] = useState<RequestTab>("new");
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [counts, setCounts] = useState<{ new: number; upcoming: number }>({ new: 0, upcoming: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (session === "guest") router.replace(`/login?next=${encodeURIComponent("/account/bookings")}`);
  }, [session, router]);

  const load = useCallback(async () => {
    setRows(null);
    setError("");
    try {
      const url = side === "requests" ? `/api/me/business/bookings?status=${tab}` : "/api/me/bookings";
      const res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { data: Booking[]; meta: { counts?: { new: number; upcoming: number } } };
      setRows(body.data);
      if (body.meta.counts) setCounts(body.meta.counts);
      // Straight to one booking, e.g. after ordering a package: ?booking={id}
      const focus = new URLSearchParams(window.location.search).get("booking");
      if (focus && /^[0-9A-Za-z]{26}$/.test(focus)) {
        window.setTimeout(() => document.getElementById(`booking-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
      }
    } catch {
      setError("We couldn't load your bookings. Please try again.");
      setRows([]);
    }
  }, [side, tab]);

  useEffect(() => {
    if (session === "authenticated") void load();
  }, [session, load]);

  function updated(b: Booking, message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
    // Accepting or declining moves it to another tab; cancelling just changes it here.
    if (side === "requests") void load();
    else setRows((list) => list?.map((x) => (x.id === b.id ? b : x)) ?? null);
  }

  if (session !== "authenticated") return <p className="mt-6 text-sm text-muted">Loading…</p>;

  return (
    <div className="mt-4">
      {artisan ? (
        <div className="inline-flex rounded-xl bg-sand p-1">
          {(
            [
              ["requests", "Requests to you"],
              ["mine", "Your bookings"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => router.replace(id === "requests" ? pathname : `${pathname}?tab=mine`, { scroll: false })}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors",
                side === id ? "bg-card text-ink shadow-[var(--shadow-card)]" : "text-muted hover:text-ink",
              )}
            >
              {label}
              {id === "requests" && counts.new ? <span className="rounded-full bg-amber-500 px-1.5 text-xs text-ink">{counts.new}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      {side === "requests" ? (
        <div className="mt-4 flex flex-wrap items-end gap-1 border-b border-line">
          {requestTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "relative -mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold",
                tab === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.id !== "past" ? (
                <span className={cn("rounded-full px-1.5 text-xs", t.id === "new" && counts.new ? "bg-amber-500 text-ink" : "text-subtle")}>{counts[t.id]}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {notice ? <p className="mt-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-sm text-danger-600">{error}</p> : null}

      <div className="mt-5 max-w-3xl space-y-4">
        {rows === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
            {side === "requests" ? (
              <p className="text-sm text-muted">
                {tab === "new" ? "No new requests. Customers book you from your business page." : tab === "upcoming" ? "No active bookings right now." : "Nothing here yet."}
              </p>
            ) : (
              <>
                <p className="text-sm text-muted">You haven&apos;t booked anyone yet.</p>
                <Link href="/hire" className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
                  Book an artisan
                </Link>
              </>
            )}
          </div>
        ) : (
          rows.map((b) => <BookingCard key={b.id} booking={b} onUpdated={updated} reviewNow={params.get("review") === b.id} />)
        )}
      </div>
    </div>
  );
}

function BookingCard({
  booking: b,
  onUpdated,
  reviewNow = false,
}: {
  booking: Booking;
  onUpdated: (b: Booking, message: string) => void;
  /** Arrived from the "Rate them" email for this booking. */
  reviewNow?: boolean;
}) {
  const [open, setOpen] = useState<"accept" | "decline" | "cancel" | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const artisanView = b.viewer === "artisan";
  const status = statusLabel[b.status];
  const who = artisanView ? b.customer.name : b.shop.name;

  async function run(action: "accept" | "decline" | "cancel") {
    setBusy(true);
    setError("");
    try {
      const body = action === "cancel" ? { reason: text.trim() || undefined } : { reply: text.trim() || undefined };
      const next = await act(b.id, action, body);
      setOpen(null);
      setText("");
      onUpdated(next, action === "accept" ? "Accepted. We've told the customer." : action === "decline" ? "Declined. We've told the customer." : "Request cancelled.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article id={`booking-${b.id}`} className="scroll-mt-24 overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-3 p-4 sm:p-5">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sand">
          <SafeImage
            src={(artisanView ? b.customer.avatarUrl : b.shop.coverUrl) ?? ""}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
            fallback={<span className="flex h-full w-full items-center justify-center text-base font-bold text-ink-3">{who.charAt(0).toUpperCase()}</span>}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {artisanView ? (
              <p className="flex items-center gap-1 font-extrabold">
                {who}
                {b.customer.isVerified ? (
                  <span className="text-brand-500" title="ID verified">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                ) : null}
              </p>
            ) : (
              <Link href={`/shops/${b.shop.slug}`} className="font-extrabold hover:underline">
                {who}
              </Link>
            )}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-bold",
                status.tone === "good" ? "bg-primary-soft text-brand-700" : status.tone === "wait" ? "bg-amber-100 text-amber-900" : "bg-sand text-muted",
              )}
            >
              {status.text}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-ink-3">
            {b.trade.name} · {whenLabel(b.wantedAt, b.whenType)}
          </p>
          <p className="text-xs text-muted">
            {artisanView ? meetLabel[b.mode].artisan : meetLabel[b.mode].customer} · sent {timeAgo(b.createdAt)} · {b.reference}
          </p>
        </div>
      </div>

      <div className="space-y-3 border-t border-line px-4 py-4 text-sm sm:px-5">
        {b.details.length ? (
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {b.details.map((d) => (
              <div key={d.key}>
                <dt className="text-xs text-muted">{d.label}</dt>
                <dd className="whitespace-pre-line font-medium">{d.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className="whitespace-pre-line text-ink-3">{b.note}</p>
        {b.photos.length ? (
          <div className="flex flex-wrap gap-2">
            {b.photos.map((p) => (
              <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className="relative block h-20 w-20 overflow-hidden rounded-xl bg-sand">
                <SafeImage src={p.url} alt="" fill sizes="80px" className="object-cover" fallback={<span className="block h-full w-full bg-sand" />} />
              </a>
            ))}
          </div>
        ) : null}
        {b.address ? (
          <p>
            <span className="text-xs text-muted">Address: </span>
            <span className="font-medium">{b.address}</span>
            {b.landmark ? <span className="text-muted"> · {b.landmark}</span> : null}
          </p>
        ) : null}
        {!artisanView && b.shop.address ? (
          <p>
            <span className="text-xs text-muted">Their address: </span>
            <span className="font-medium">{b.shop.address}</span>
            {b.shop.place ? <span className="text-muted">, {b.shop.place}</span> : null}
          </p>
        ) : null}
        {b.reply ? (
          <p className="rounded-xl bg-sand px-3.5 py-2.5">
            <span className="block text-xs text-muted">{artisanView ? "Your message" : `Message from ${b.shop.name}`}</span>
            {b.reply}
          </p>
        ) : null}
        {artisanView && b.can.accept && b.expiresAt ? (
          <p className="text-xs font-semibold text-amber-900">Answer within {timeLeft(b.expiresAt)}, or the request closes.</p>
        ) : null}
        {!artisanView && b.status === "requested" ? <p className="text-xs text-muted">You don&apos;t pay anything until they accept and you agree a price.</p> : null}
      </div>

      <BookingMoney booking={b} onUpdated={onUpdated} />
      <BookingReview booking={b} autoOpen={reviewNow} onUpdated={onUpdated} />

      {b.can.accept || b.can.decline || b.can.cancel ? (
        <div className="border-t border-line px-4 py-3 sm:px-5">
          {open ? (
            <div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">
                  {open === "accept" ? "Message to the customer (optional)" : open === "decline" ? "Why can't you take it?" : "Why are you cancelling? (optional)"}
                </span>
                <textarea
                  rows={2}
                  value={text}
                  maxLength={1000}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={
                    open === "accept" ? "e.g. See you on Saturday by 10am." : open === "decline" ? "e.g. I'm fully booked that week." : "e.g. I found someone closer."
                  }
                  className="w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none"
                />
              </label>
              {error ? <p className="mt-1.5 text-sm text-danger-600">{error}</p> : null}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={busy || (open === "decline" && text.trim().length < 5)}
                  onClick={() => void run(open)}
                  className={cn(
                    "inline-flex h-10 items-center rounded-[10px] px-4 text-sm font-semibold disabled:opacity-60",
                    open === "accept" ? "bg-ink text-white" : "bg-danger-600 text-white",
                  )}
                >
                  {busy ? "Saving…" : open === "accept" ? "Accept request" : open === "decline" ? "Decline request" : "Cancel request"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(null);
                    setError("");
                  }}
                  className="inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-muted hover:text-ink"
                >
                  Back
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {b.can.accept ? (
                <button type="button" onClick={() => setOpen("accept")} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
                  Accept
                </button>
              ) : null}
              {b.can.decline ? (
                <button
                  type="button"
                  onClick={() => setOpen("decline")}
                  className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/30"
                >
                  Decline
                </button>
              ) : null}
              {b.can.cancel ? (
                <button type="button" onClick={() => setOpen("cancel")} className="text-sm font-semibold text-danger-600 underline-offset-4 hover:underline">
                  Cancel request
                </button>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}
