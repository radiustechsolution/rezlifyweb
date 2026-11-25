"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchSiteLeads, SiteError, updateSiteLead, type LeadFilter, type LeadList, type SiteLead } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * Requests customers sent from the business's website. Open ones first; mark each as contacted,
 * won or lost as it goes, or as spam to hide it. Calling or WhatsApp-ing is one tap.
 */

const TABS: { id: LeadFilter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
  { id: "spam", label: "Spam" },
];

const STATUS: Record<SiteLead["status"], { label: string; tone: string }> = {
  new: { label: "New", tone: "bg-brand-700 text-white" },
  contacted: { label: "Contacted", tone: "bg-amber-100 text-amber-900" },
  won: { label: "Won", tone: "bg-primary-soft text-brand-700" },
  lost: { label: "Lost", tone: "bg-sand text-muted" },
  spam: { label: "Spam", tone: "bg-sand text-muted" },
};

function when(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
}

function intl(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("0") ? `234${d.slice(1)}` : d;
}

export function SiteRequestsInbox() {
  const [tab, setTab] = useState<LeadFilter>("open");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<LeadList | null>(null);
  const [error, setError] = useState("");
  const [signIn, setSignIn] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setList(await fetchSiteLeads(tab, page));
    } catch (e) {
      if (e instanceof SiteError && e.status === 401) setSignIn(true);
      else setError(e instanceof SiteError ? e.message : "We couldn't load your requests. Please try again.");
    }
  }, [tab, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function change(lead: SiteLead, patch: { status?: SiteLead["status"]; read?: boolean }) {
    // Show it straight away; the list refreshes after.
    setList((l) => (l ? { ...l, data: l.data.map((x) => (x.id === lead.id ? { ...x, ...patch, read: patch.read ?? x.read } : x)) } : l));
    try {
      await updateSiteLead(lead.id, patch);
      if (patch.status) void load();
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't save that. Please try again.");
      void load();
    }
  }

  if (signIn) {
    return (
      <p className="rounded-2xl border border-line bg-card p-6 text-sm">
        Please{" "}
        <Link href="/login?next=/account/website/requests" className="font-semibold text-brand-700 underline">
          sign in
        </Link>{" "}
        to see your requests.
      </p>
    );
  }

  return (
    <div>
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">
        ← Your webpage
      </Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Requests from your website</h1>
      <p className="mt-1 text-sm text-muted">
        What customers sent with the request form. Reply quickly: people often ask a few businesses at once. Payment for these jobs is between you and the customer.
      </p>

      <div className="mt-6 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setPage(1);
              setList(null);
            }}
            className={cn("relative -mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold", tab === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-xs", t.id === "open" && list?.meta.unread ? "bg-brand-700 text-white" : "text-muted")}>{list?.meta.counts[t.id] ?? ""}</span>
          </button>
        ))}
      </div>

      {error ? <p className="mt-4 text-sm font-medium text-danger-600">{error}</p> : null}

      <div className="mt-5 space-y-3">
        {list === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : list.data.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {tab === "open" ? (
              <>
                No open requests. New ones show here, and you get an email for each.
                <br />
                Make sure the <b>Request form</b> section is switched on in your webpage.
              </>
            ) : (
              "Nothing here."
            )}
          </div>
        ) : (
          list.data.map((lead) => <LeadCard key={lead.id} lead={lead} onChange={(patch) => void change(lead, patch)} />)
        )}
      </div>

      {list && list.meta.lastPage > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-10 rounded-xl px-4 font-semibold hover:bg-sand disabled:opacity-40">
            Newer
          </button>
          <span className="text-muted">
            Page {list.meta.page} of {list.meta.lastPage}
          </span>
          <button type="button" disabled={page >= list.meta.lastPage} onClick={() => setPage((p) => p + 1)} className="h-10 rounded-xl px-4 font-semibold hover:bg-sand disabled:opacity-40">
            Older
          </button>
        </div>
      ) : null}
    </div>
  );
}

function LeadCard({ lead, onChange }: { lead: SiteLead; onChange: (patch: { status?: SiteLead["status"]; read?: boolean }) => void }) {
  const [open, setOpen] = useState(!lead.read);
  const st = STATUS[lead.status];
  const pieces = (lead.items ?? []).reduce((n, it) => n + it.qty, 0);
  const what = pieces ? `${pieces} item${pieces === 1 ? "" : "s"}` : lead.service;
  const greeting = pieces
    ? `Hello ${lead.name.split(" ")[0]}, thanks for your order (${(lead.items ?? []).map((it) => `${it.qty} × ${it.name}`).join(", ")}).`
    : `Hello ${lead.name.split(" ")[0]}, thanks for your request${lead.service ? ` for ${lead.service}` : ""}.`;
  const money = (n: number) => `₦${n.toLocaleString("en-NG")}`;

  return (
    <article className={cn("rounded-2xl border bg-card", lead.read ? "border-line" : "border-brand-700/40 shadow-[0_8px_24px_-18px_rgb(5_79_49/0.6)]")}>
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!lead.read) onChange({ read: true });
        }}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand text-sm font-bold">{lead.name.slice(0, 1).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className={cn("text-[15px]", lead.read ? "font-semibold" : "font-extrabold")}>{lead.name}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", st.tone)}>{st.label}</span>
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">
            {[what, lead.area].filter(Boolean).join(" · ") || "Request"} · {when(lead.createdAt)}
          </span>
        </span>
        <span className={cn("mt-2 text-muted transition-transform", open && "rotate-180")}>⌄</span>
      </button>

      {open ? (
        <div className="space-y-4 border-t border-line p-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Phone</dt>
              <dd className="font-semibold">{lead.phone}</dd>
            </div>
            {lead.service ? (
              <div>
                <dt className="text-xs text-muted">Service</dt>
                <dd className="font-semibold">{lead.service}</dd>
              </div>
            ) : null}
            {lead.area ? (
              <div>
                <dt className="text-xs text-muted">Area</dt>
                <dd className="font-semibold">{lead.area}</dd>
              </div>
            ) : null}
            {lead.handoverLabel ? (
              <div>
                <dt className="text-xs text-muted">How</dt>
                <dd className="font-semibold">{lead.handoverLabel}</dd>
              </div>
            ) : null}
            {lead.wantedOn ? (
              <div>
                <dt className="text-xs text-muted">When</dt>
                <dd className="font-semibold">{new Date(`${lead.wantedOn}T12:00:00`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })}</dd>
              </div>
            ) : null}
          </dl>
          {lead.answers?.length ? (
            <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line p-3.5 text-sm sm:grid-cols-2">
              {lead.trade ? (
                <div>
                  <dt className="text-xs text-muted">Trade</dt>
                  <dd className="font-semibold">{lead.trade}</dd>
                </div>
              ) : null}
              {lead.answers.map((a) => (
                <div key={a.key}>
                  <dt className="text-xs text-muted">{a.label}</dt>
                  <dd className="font-semibold">{a.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {lead.photos?.length ? (
            <div className="flex flex-wrap gap-2">
              {lead.photos.map((u) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="block h-24 w-24 overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="Photo from the customer" className="h-full w-full object-cover" />
                </a>
              ))}
            </div>
          ) : null}
          {lead.items?.length ? (
            <div className="overflow-hidden rounded-xl border border-line">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-line">
                  {lead.items.map((it, i) => (
                    <tr key={i}>
                      <td className="px-3.5 py-2">
                        <span className="font-semibold">{it.name}</span>
                        {it.group ? <span className="block text-xs text-muted">{it.group}</span> : null}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">× {it.qty}</td>
                      <td className="px-3.5 py-2 text-right tabular-nums text-muted">{it.price !== null ? money(it.price * it.qty) : "On request"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {lead.estimate !== null ? (
                <div className="flex items-baseline justify-between gap-3 border-t border-line bg-sand px-3.5 py-2.5 text-sm">
                  <span className="text-muted">{lead.estimatePartial ? "Estimate (some items on request)" : "Estimate"}</span>
                  <span className="text-base font-extrabold tabular-nums">{money(lead.estimate)}</span>
                </div>
              ) : null}
            </div>
          ) : null}
          {lead.details ? <p className="whitespace-pre-line rounded-xl bg-sand px-3.5 py-3 text-sm leading-relaxed">{lead.details}</p> : null}

          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/${intl(lead.phone)}?text=${encodeURIComponent(greeting)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => lead.status === "new" && onChange({ status: "contacted" })}
              className="inline-flex h-10 items-center rounded-xl bg-[#25D366] px-4 text-sm font-bold text-white"
            >
              WhatsApp
            </a>
            <a href={`tel:${lead.phone}`} onClick={() => lead.status === "new" && onChange({ status: "contacted" })} className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-bold text-white">
              Call
            </a>
            <span className="flex-1" />
            {lead.status !== "won" ? (
              <button type="button" onClick={() => onChange({ status: "won" })} className="h-10 rounded-xl px-3 text-sm font-semibold text-brand-700 hover:bg-primary-soft">
                Won the job
              </button>
            ) : null}
            {lead.status !== "lost" ? (
              <button type="button" onClick={() => onChange({ status: "lost" })} className="h-10 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-sand">
                Didn&apos;t work out
              </button>
            ) : null}
            {lead.status !== "spam" ? (
              <button type="button" onClick={() => onChange({ status: "spam" })} className="h-10 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-sand">
                Spam
              </button>
            ) : (
              <button type="button" onClick={() => onChange({ status: "new" })} className="h-10 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-sand">
                Not spam
              </button>
            )}
          </div>
        </div>
      ) : null}
    </article>
  );
}
