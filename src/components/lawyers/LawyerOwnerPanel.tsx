"use client";

import { useCallback, useEffect, useState } from "react";
import { LawyerForm } from "@/components/lawyers/LawyerForm";
import { ScalesIcon, VerifiedLawyer } from "@/components/lawyers/LawyerParts";
import { fetchMyLawyer, naira, sayIPaid, type MyLawyer } from "@/lib/lawyers";
import { cn } from "@/lib/utils";

const longDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
const day = (d: string) => longDate.format(new Date(d));
const daysLeft = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000);

/**
 * The owner's lawyer listing, on their business page: send details for checking, pay for the
 * listing by transfer, see when it ends and renew. Clients never pay; only the listing does.
 */
export function LawyerOwnerPanel({ invite = false }: { invite?: boolean }) {
  const [data, setData] = useState<MyLawyer | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData(await fetchMyLawyer());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 6000);
    return () => clearTimeout(t);
  }, [flash]);

  if (failed) {
    return (
      <Shell>
        <p className="text-sm text-muted">We couldn&apos;t load your lawyer listing.</p>
        <button type="button" onClick={() => void load()} className="mt-3 text-sm font-semibold underline underline-offset-4">
          Try again
        </button>
      </Shell>
    );
  }
  if (!data) {
    return (
      <Shell>
        <div className="space-y-2" aria-hidden>
          <div className="h-4 w-48 animate-pulse rounded bg-sand" />
          <div className="h-4 w-72 animate-pulse rounded bg-sand" />
        </div>
      </Shell>
    );
  }

  const p = data.profile;
  // Shops and artisans only see this once they ask for it; professionals see the invite.
  if (!p && !invite) return null;

  const fee = `${naira(data.listing.feeNaira)} for ${data.listing.periodMonths} months`;
  const form = open ? (
    <LawyerForm
      data={data}
      onClose={() => setOpen(false)}
      onSent={(d) => {
        setData(d);
        setOpen(false);
        setFlash("Thanks! We'll check your details, usually within a working day, and email you.");
      }}
    />
  ) : null;

  let body: React.ReactNode;
  if (!p) {
    body = (
      <>
        <Title>Are you a lawyer? Get listed in Find a lawyer</Title>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-3">
          Clients in your area find you and contact you directly by call, WhatsApp or email. You keep all your fees: we don&apos;t take a cut and never charge
          your clients. The listing is {fee}.
        </p>
        <Steps active={0} />
        <div className="mt-4">
          {data.canApply ? (
            <Primary onClick={() => setOpen(true)}>Send your lawyer details</Primary>
          ) : (
            <p className="rounded-xl bg-sand px-3.5 py-2.5 text-sm text-ink-3">You can send your lawyer details once our team approves your business.</p>
          )}
        </div>
      </>
    );
  } else if (p.status === "pending") {
    body = (
      <>
        <Title>We&apos;re checking your details</Title>
        <p className="mt-1 text-sm text-ink-3">
          We check your enrolment number ({p.enrolmentNumber}) and call-to-bar certificate, usually within a working day. We&apos;ll email you.
        </p>
        <Steps active={1} />
      </>
    );
  } else if (p.status === "rejected") {
    body = (
      <>
        <Title>We couldn&apos;t verify your details</Title>
        {p.reason ? <p className="mt-2 rounded-xl bg-danger-50 px-3.5 py-2.5 text-sm text-danger-600">{p.reason}</p> : null}
        <div className="mt-4">
          <Primary onClick={() => setOpen(true)}>Fix and send again</Primary>
        </div>
      </>
    );
  } else if (p.pendingPayment) {
    body = (
      <>
        <Title>We&apos;re confirming your payment</Title>
        <p className="mt-1 text-sm text-ink-3">
          You told us you paid {naira(p.pendingPayment.amountNaira)}
          {p.pendingPayment.payerName ? ` from ${p.pendingPayment.payerName}` : ""}. Once we see it, your listing goes live
          {p.listed && p.listedUntil ? ` and runs ${data.listing.periodMonths} months past ${day(p.listedUntil)}` : ""}. Usually within a working day.
        </p>
        {p.listed ? <ListedLine until={p.listedUntil} /> : <Steps active={2} />}
      </>
    );
  } else if (p.listed && p.listedUntil && daysLeft(p.listedUntil) > 14) {
    body = (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <Title>You&apos;re listed in Find a lawyer</Title>
          <VerifiedLawyer />
        </div>
        <ListedLine until={p.listedUntil} />
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="#lawyer" className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/30">
            See what clients see
          </a>
          <a href="/lawyers" className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/30">
            Open the directory
          </a>
          <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-muted hover:text-ink">
            Change details
          </button>
        </div>
      </>
    );
  } else {
    // Approved: first payment, a renewal close to the end, or a lapsed listing.
    const renewing = p.listedUntil !== null;
    const ended = renewing && !p.listed;
    body = (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <Title>{!renewing ? "You're verified. Pay to go live" : ended ? "Your listing has ended" : "Renew your listing"}</Title>
          <VerifiedLawyer />
        </div>
        <p className="mt-1 text-sm text-ink-3">
          {!renewing
            ? `Pay ${fee} and clients can find you in Find a lawyer.`
            : ended
              ? `Clients can't find you right now. Pay ${fee} to come back.`
              : `It ends ${day(p.listedUntil as string)}. Pay now and we add ${data.listing.periodMonths} months to the end, so you lose no days.`}
        </p>
        {!renewing ? <Steps active={2} /> : null}
        {p.lastDeclined ? (
          <p className="mt-3 rounded-xl bg-danger-50 px-3.5 py-2.5 text-sm text-danger-600">
            We couldn&apos;t find your last payment{p.lastDeclined.reason ? `: ${p.lastDeclined.reason}` : "."}
          </p>
        ) : null}
        <PayBox data={data} onPaid={(d) => { setData(d); setFlash("Thanks! We'll confirm your payment and list you, usually within a working day."); }} />
      </>
    );
  }

  return (
    <Shell>
      {flash ? (
        <p role="status" className="mb-4 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm font-medium text-brand-700">
          {flash}
        </p>
      ) : null}
      {body}
      {form}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section aria-label="Your lawyer listing" className="mt-6 overflow-hidden rounded-[20px] border border-[#E6D9C4] bg-[#FBF7F0]">
      <div className="flex gap-4 p-5 sm:p-6">
        <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2B2118] text-[#E9D8BE] sm:flex">
          <ScalesIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#7A5230]">Only you see this · Lawyer listing</p>
          {children}
        </div>
      </div>
    </section>
  );
}

const Title = ({ children }: { children: React.ReactNode }) => <h2 className="text-lg font-extrabold leading-snug">{children}</h2>;

function Primary({ children, onClick, busy = false }: { children: React.ReactNode; onClick: () => void; busy?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#2B2118] px-5 text-sm font-semibold text-white hover:bg-[#3D2F22] disabled:opacity-60">
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
      {children}
    </button>
  );
}

function Steps({ active }: { active: number }) {
  const steps = ["Send your details", "We check them", "Pay for the listing", "Clients find you"];
  return (
    <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {steps.map((s, i) => (
        <li
          key={s}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold",
            i < active ? "bg-[#EFE5D4] text-[#5C3E24]" : i === active ? "bg-[#2B2118] text-white" : "bg-white text-muted ring-1 ring-[#E6D9C4]",
          )}
        >
          <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px]", i === active ? "bg-white/15" : "bg-white/70")}>
            {i < active ? "✓" : i + 1}
          </span>
          {s}
        </li>
      ))}
    </ol>
  );
}

function ListedLine({ until }: { until: string | null }) {
  if (!until) return null;
  const left = daysLeft(until);
  return (
    <p className="mt-2 text-sm text-ink-3">
      Listed until <span className="font-bold text-ink">{day(until)}</span>
      {left > 0 ? ` · ${left} day${left === 1 ? "" : "s"} left` : ""}. We remind you a week before it ends.
    </p>
  );
}

function PayBox({ data, onPaid }: { data: MyLawyer; onPaid: (d: MyLawyer) => void }) {
  const p = data.profile!;
  const bank = data.listing.bank;
  const [payer, setPayer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (k: string, v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(k);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard not allowed */
    }
  };

  async function paid() {
    setBusy(true);
    setError(null);
    try {
      onPaid(await sayIPaid(payer.trim(), ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't send that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!bank) {
    return <p className="mt-4 rounded-xl bg-sand px-3.5 py-2.5 text-sm text-ink-3">Payment details aren&apos;t set up yet. Please contact us to pay for your listing.</p>;
  }

  const rows = [
    { k: "amount", label: "Amount", value: naira(data.listing.feeNaira), copy: String(data.listing.feeNaira) },
    { k: "bank", label: "Bank", value: bank.name, copy: null },
    { k: "acct", label: "Account number", value: bank.accountNumber, copy: bank.accountNumber },
    { k: "name", label: "Account name", value: bank.accountName, copy: null },
    { k: "ref", label: "Narration / reference", value: p.reference, copy: p.reference },
  ];

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
      <dl className="divide-y divide-[#EFE5D4] rounded-2xl bg-white px-4 ring-1 ring-[#E6D9C4]">
        {rows.map((r) => (
          <div key={r.k} className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-xs text-muted">{r.label}</dt>
            <dd className="flex items-center gap-2 text-right text-sm font-bold">
              <span className={r.k === "acct" || r.k === "ref" ? "font-mono tracking-wide" : undefined}>{r.value}</span>
              {r.copy ? (
                <button type="button" onClick={() => void copy(r.k, r.copy as string)} className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-[#7A5230] hover:bg-[#F4EEE4]">
                  {copied === r.k ? "Copied" : "Copy"}
                </button>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#E6D9C4]">
        <div>
          <label htmlFor="lw-payer" className="text-sm font-semibold">
            Name on the account you paid from
          </label>
          <input
            id="lw-payer"
            value={payer}
            maxLength={120}
            onChange={(e) => setPayer(e.target.value)}
            placeholder="Helps us find your transfer"
            className="mt-1.5 h-11 w-full rounded-[10px] border border-line-strong px-3 text-sm focus:border-ink/40 focus:outline-none"
          />
          {error ? <p className="mt-1.5 text-xs font-medium text-danger-600">{error}</p> : null}
        </div>
        <Primary onClick={() => void paid()} busy={busy}>
          {busy ? "Sending…" : "I've paid"}
        </Primary>
      </div>
    </div>
  );
}
