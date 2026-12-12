"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { BuilderLoading } from "./builder/BuilderLoading";
import { useSessionStatus } from "@/lib/session";
import { fetchEnquiries, updateEnquiry, type Enquiry, type EnquiryList, type EnquiryStatus } from "@/lib/site-enquiries";

const TABS: { key: EnquiryStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "won", label: "Won" },
  { key: "lost", label: "Lost" },
];

const STATUS_LABEL: Record<EnquiryStatus, string> = { new: "New", contacted: "Contacted", won: "Won", lost: "Lost" };
const STATUS_STYLE: Record<EnquiryStatus, string> = {
  new: "bg-amber-100 text-amber-900",
  contacted: "bg-blue-100 text-blue-900",
  won: "bg-green-100 text-green-900",
  lost: "bg-zinc-200 text-zinc-700",
};

const small = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/40 disabled:opacity-50";

function when(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function wanted(date: string) {
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
}

/** "+2348031234567" → digits WhatsApp wants. */
const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

/** Messages visitors sent from the website: call or WhatsApp them, then mark how it went. */
export function EnquiriesPanel() {
  const session = useSessionStatus();
  const [tab, setTab] = useState<EnquiryStatus | "all">("all");
  const [list, setList] = useState<EnquiryList | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async (which: EnquiryStatus | "all") => {
    try {
      setList(await fetchEnquiries(which === "all" ? undefined : which));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load your enquiries.");
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/enquiries")}`);
    if (session !== "authenticated") return;
    const timer = window.setTimeout(() => void load(tab), 0);
    return () => window.clearTimeout(timer);
  }, [session, tab, load]);

  async function change(item: Enquiry, input: { status?: EnquiryStatus; read?: boolean }) {
    setBusyId(item.id);
    try {
      await updateEnquiry(item.id, input);
      await load(tab);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not save. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  const total = list ? Object.values(list.counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">← Your website</Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Enquiries</h1>
      <p className="mt-1 text-sm text-muted">Messages people send from your website. Call or message them soon: people usually go with whoever replies first.</p>

      <div role="tablist" aria-label="Filter enquiries" className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count = list ? (t.key === "all" ? total : list.counts[t.key]) : null;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold", tab === t.key ? "border-ink bg-ink text-white" : "border-line-strong bg-card hover:border-ink/40")}>
              {t.label}
              {count !== null && <span className={cn("text-[12px]", tab === t.key ? "opacity-80" : "text-muted")}>{count}</span>}
            </button>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {!error && !list && <BuilderLoading label="Loading your enquiries…" />}

      {list && list.data.length === 0 && (
        <div className="mt-6 rounded-[16px] border border-dashed border-line-strong p-8 text-center text-sm text-muted">
          {total === 0 ? "No enquiries yet. When someone fills in the form on your website, it shows here and we email you." : "Nothing here."}
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {list?.data.map((item) => (
          <li key={item.id} className={cn("rounded-[16px] border bg-card p-4", item.isNew ? "border-amber-300" : "border-line")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[16px] font-bold">
                  {item.name}
                  {item.isNew && <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 align-middle text-[11px] font-bold text-white">NEW</span>}
                </p>
                <p className="text-[13px] text-muted">{when(item.createdAt)}</p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-[12px] font-bold", STATUS_STYLE[item.status])}>{STATUS_LABEL[item.status]}</span>
            </div>

            <dl className="mt-3 space-y-1 text-[14px]">
              {item.service && <div><dt className="inline font-semibold">Wants: </dt><dd className="inline">{item.service}</dd></div>}
              {item.wantedOn && <div><dt className="inline font-semibold">Day: </dt><dd className="inline">{wanted(item.wantedOn)}{item.wantedTime ? ` at ${item.wantedTime}` : ""}</dd></div>}
              {item.details && <div><dt className="inline font-semibold">Message: </dt><dd className="inline whitespace-pre-line">{item.details}</dd></div>}
              {item.email && <div><dt className="inline font-semibold">Email: </dt><dd className="inline break-all">{item.email}</dd></div>}
            </dl>

            <div className="mt-4 flex flex-wrap gap-2">
              {item.phone ? (
                <>
                  <a href={`tel:${item.phone}`} onClick={() => item.isNew && void updateEnquiry(item.id, { read: true })} className={cn(small, "bg-ink text-white hover:bg-ink-3")}>Call {item.phone}</a>
                  <a href={waLink(item.phone)} target="_blank" rel="noopener noreferrer" onClick={() => item.isNew && void updateEnquiry(item.id, { read: true })} className={small}>WhatsApp</a>
                </>
              ) : item.email ? (
                <a href={`mailto:${item.email}`} onClick={() => item.isNew && void updateEnquiry(item.id, { read: true })} className={cn(small, "bg-ink text-white hover:bg-ink-3")}>Email {item.email}</a>
              ) : null}
              {item.isNew && <button type="button" className={small} disabled={busyId === item.id} onClick={() => void change(item, { read: true })}>Mark as seen</button>}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <span className="text-[13px] font-semibold text-muted">How did it go?</span>
              {(["contacted", "won", "lost"] as const).map((s) => (
                <button key={s} type="button" disabled={busyId === item.id || item.status === s} aria-pressed={item.status === s} onClick={() => void change(item, { status: s })} className={cn(small, "h-9 px-3", item.status === s && "border-ink bg-ink/5")}>
                  {STATUS_LABEL[s]}
                </button>
              ))}
              {item.status !== "new" && (
                <button type="button" disabled={busyId === item.id} onClick={() => void change(item, { status: "new" })} className="text-[13px] font-semibold text-muted hover:text-ink hover:underline">Back to new</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
