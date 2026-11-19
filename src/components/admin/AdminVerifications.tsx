"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Status = "pending" | "approved" | "rejected";

type Check = {
  id: number;
  status: Status;
  submittedAt: string | null;
  bvnLast4: string;
  nameOnBvn: string | null;
  faceMatch: number | null;
  liveness: number | null;
  hasSelfie: boolean;
  user: { id: string; name: string; email: string; phone: string | null; joinedAt: string | null };
  bankAccount: { bankName: string; accountName: string; last4: string } | null;
  business: { name: string; slug: string; status: string } | null;
  reason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
};

const tabs: { id: Status; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Turned down" },
];

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

const reasons = [
  "The selfie is too dark or blurry to see your face clearly.",
  "The selfie doesn't look like the photo on your BVN record.",
  "The selfie looks like a photo of a photo or of a screen. Please take it live.",
  "More than one person is in the selfie. Please take it alone.",
];

/** Staff: getting-paid checks that passed the automatic BVN + live selfie checks, for a person to confirm. */
export function AdminVerifications() {
  const [tab, setTab] = useState<Status>("pending");
  const [rows, setRows] = useState<Check[] | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(
    async (p: number) => {
      setError("");
      if (p === 1) setRows(null);
      try {
        const res = await fetch(`/api/admin/verifications?status=${tab}${p > 1 ? `&page=${p}` : ""}`, { headers: { Accept: "application/json" }, cache: "no-store" });
        if (!res.ok) throw new Error();
        const body = (await res.json()) as { data: Check[]; meta: { page: number; lastPage: number; counts: { pending: number } } };
        setRows((prev) => (p === 1 ? body.data : [...(prev ?? []), ...body.data]));
        setPage(body.meta.page);
        setLastPage(body.meta.lastPage);
        setWaiting(body.meta.counts.pending);
      } catch {
        setError("We couldn't load verifications. Please try again.");
        setRows((prev) => prev ?? []);
      }
    },
    [tab],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  function decided(id: number, message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
    setRows((list) => list?.filter((c) => c.id !== id) ?? null);
    setWaiting((n) => Math.max(0, n - 1));
  }

  return (
    <div className="mt-6 max-w-4xl">
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold",
              tab === t.id ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3 hover:border-ink/30",
            )}
          >
            {t.label}
            {t.id === "pending" ? (
              <span className={cn("rounded-full px-1.5 text-xs", waiting ? "bg-amber-500 text-ink" : tab === t.id ? "text-white/70" : "text-subtle")}>{waiting}</span>
            ) : null}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        These passed the automatic checks: a live selfie, matching the photo on the BVN record. Look at the selfie and confirm it&apos;s a real, clear photo of one
        person, and that the names make sense.
      </p>

      {notice ? <p className="mt-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-sm text-danger-600">{error}</p> : null}

      <div className="mt-5 space-y-4">
        {rows === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {tab === "pending" ? "Nothing waiting. 🎉" : "Nothing here yet."}
          </p>
        ) : (
          rows.map((c) => <CheckCard key={c.id} check={c} onDecided={decided} />)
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

function Score({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  const good = value >= 85;
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", good ? "bg-primary-soft text-brand-700" : "bg-amber-100 text-amber-900")}>
      {label} {Math.round(value)}%
    </span>
  );
}

function CheckCard({ check: c, onDecided }: { check: Check; onDecided: (id: number, message: string) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(false);

  async function decide(action: "approve" | "reject") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/verifications/${c.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(action === "reject" ? { reason: reason.trim() } : {}),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
      if (!res.ok) throw new Error(body.errors ? Object.values(body.errors)[0]?.[0] : body.message ?? "Something went wrong.");
      onDecided(c.id, `${c.user.name}: ${body.message ?? "Done."}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        <button
          type="button"
          onClick={() => setZoom((z) => !z)}
          className={cn("relative shrink-0 overflow-hidden rounded-2xl bg-sand transition-all", zoom ? "h-96 w-72" : "h-40 w-32")}
          aria-label={zoom ? "Make the selfie smaller" : "Make the selfie bigger"}
        >
          {c.hasSelfie ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/admin/verifications/${c.id}/selfie`} alt={`Selfie of ${c.user.name}`} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-muted">No selfie kept</span>
          )}
        </button>

        <div className="min-w-0 flex-1 text-sm">
          <p className="text-base font-extrabold">{c.user.name}</p>
          <p className="text-xs text-muted">
            {c.user.email}
            {c.user.phone ? ` · ${c.user.phone}` : ""}
            {c.user.joinedAt ? ` · joined ${when.format(new Date(c.user.joinedAt))}` : ""}
          </p>

          <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Name on BVN</dt>
              <dd className="font-semibold">
                {c.nameOnBvn ?? "Unknown"} <span className="font-normal text-muted">(••••{c.bvnLast4})</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Bank account</dt>
              <dd className="font-semibold">{c.bankAccount ? `${c.bankAccount.accountName} · ${c.bankAccount.bankName} ••••${c.bankAccount.last4}` : "Not added yet"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Business</dt>
              <dd className="font-semibold">
                {c.business ? (
                  <Link href={`/shops/${c.business.slug}`} className="hover:underline">
                    {c.business.name}
                  </Link>
                ) : (
                  "None"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Sent</dt>
              <dd>{c.submittedAt ? when.format(new Date(c.submittedAt)) : ""}</dd>
            </div>
          </dl>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <Score label="Face match" value={c.faceMatch} />
            <Score label="Live person" value={c.liveness} />
          </div>
          {c.business && c.status === "pending" ? (
            <p className="mt-2 text-xs text-muted">Approving makes this selfie the profile picture on their business page.</p>
          ) : null}
          {c.status !== "pending" ? (
            <p className="mt-2 text-xs text-muted">
              {c.status === "approved" ? "Approved" : "Turned down"}
              {c.reviewedBy ? ` by ${c.reviewedBy}` : ""}
              {c.reviewedAt ? `, ${when.format(new Date(c.reviewedAt))}` : ""}
              {c.reason ? `: ${c.reason}` : ""}
            </p>
          ) : null}
        </div>
      </div>

      {c.status === "pending" ? (
        <div className="border-t border-line px-4 py-3 text-sm sm:px-5">
          {rejecting ? (
            <div>
              <p className="mb-1.5 text-xs text-muted">Why? They see this, so say what to fix.</p>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {reasons.map((r) => (
                  <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full border border-line-strong px-2.5 py-1 text-xs hover:bg-sand">
                    {r.split(".")[0]}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none"
              />
              {error ? <p className="mt-1.5 text-danger-600">{error}</p> : null}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={busy || reason.trim().length < 10}
                  onClick={() => void decide("reject")}
                  className="inline-flex h-9 items-center rounded-[10px] bg-danger-600 px-4 font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Turn down"}
                </button>
                <button type="button" onClick={() => setRejecting(false)} className="px-2 font-semibold text-muted hover:text-ink">
                  Back
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={busy} onClick={() => void decide("approve")} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 font-semibold text-white disabled:opacity-60">
                {busy ? "Saving…" : "Approve"}
              </button>
              <button type="button" onClick={() => setRejecting(true)} className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-5 font-semibold hover:bg-sand">
                Turn down
              </button>
              {error ? <p className="text-danger-600">{error}</p> : null}
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}
