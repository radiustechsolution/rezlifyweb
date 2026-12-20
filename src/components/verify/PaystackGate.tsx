"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { VerifyError, getBanks, getStatus, lookupAccount, type Bank, type VerificationStatus } from "@/lib/verification";
import { getCheck, submitCheck, type CheckState } from "@/lib/verification-check";
import { BankPicker } from "./BankPicker";
import { SelfieCamera } from "./SelfieCamera";

const input =
  "h-12 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-base text-ink placeholder:text-subtle transition-colors hover:border-ink/25 focus:border-ink/40 focus:outline-none focus:ring-4 focus:ring-ink/5 sm:text-[15px]";

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-danger-50 px-3.5 py-3 text-sm font-medium leading-relaxed text-danger-600">
      {children}
    </p>
  );
}

const words = (s: string) => s.toUpperCase().split(/\s+/).filter(Boolean);

/**
 * The first step when the server checks sellers with Paystack. If the server uses another provider
 * (this check does not exist there), the usual two-step form is shown instead.
 */
export function PaystackGate({
  hasBusiness,
  onDone,
  fallback,
}: {
  hasBusiness: boolean;
  onDone: (s: VerificationStatus) => void;
  fallback: React.ReactNode;
}) {
  const [check, setCheck] = useState<CheckState | "classic" | null>(null);

  useEffect(() => {
    getCheck()
      .then(setCheck)
      .catch(() => setCheck("classic"));
  }, []);

  const checking = check !== null && check !== "classic" && check.state === "checking";
  useEffect(() => {
    if (!checking) return;
    let alive = true;
    const timer = window.setInterval(() => {
      getCheck()
        .then((c) => {
          if (!alive) return;
          if (c.state === "passed") {
            getStatus().then((s) => alive && onDone(s)).catch(() => undefined);
          } else {
            setCheck(c);
          }
        })
        .catch(() => undefined);
    }, 6000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [checking, onDone]);

  if (check === null) {
    return (
      <div className="flex justify-center py-10">
        <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-ink border-r-transparent" aria-hidden />
      </div>
    );
  }
  if (check === "classic") return <>{fallback}</>;

  if (check.state === "checking") {
    return (
      <div className="py-4 text-center" aria-live="polite">
        <span className="mx-auto block h-9 w-9 animate-spin rounded-full border-[3px] border-ink border-r-transparent" aria-hidden />
        <h2 className="mt-5 text-lg font-extrabold tracking-[-0.01em]">Checking with your bank</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
          This usually takes a few minutes. You can leave this page and come back: we&apos;ll keep checking.
          {check.bankName ? ` (${check.bankName} account ending ${check.accountLast4})` : ""}
        </p>
      </div>
    );
  }

  function started(c: CheckState) {
    if (c.state === "passed") {
      getStatus().then(onDone).catch(() => setCheck(c));
    } else {
      setCheck(c);
    }
  }

  return <CheckForm hasBusiness={hasBusiness} reason={check.state === "failed" ? check.reason : null} onStarted={started} />;
}

function CheckForm({ hasBusiness, reason, onStarted }: { hasBusiness: boolean; reason: string | null; onStarted: (c: CheckState) => void }) {
  const [bvn, setBvn] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [banks, setBanks] = useState<Bank[] | null>(null);
  const [bank, setBank] = useState<Bank | null>(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [looking, setLooking] = useState(false);
  const [selfie, setSelfie] = useState<Blob | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(reason ?? "");

  useEffect(() => {
    getBanks()
      .then(setBanks)
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load banks."));
  }, []);

  // Show the name on the account as soon as the bank and all 10 digits are in.
  useEffect(() => {
    setAccountName("");
    if (!bank || accountNumber.length !== 10) return;
    let alive = true;
    setLooking(true);
    const t = window.setTimeout(() => {
      lookupAccount(bank.code, accountNumber)
        .then((r) => alive && setAccountName(r.accountName))
        .catch((e) => alive && setError(e instanceof Error ? e.message : "We couldn't check that account."))
        .finally(() => alive && setLooking(false));
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [bank, accountNumber]);

  const typed = [...words(firstName), ...words(lastName)];
  const looksDifferent = accountName !== "" && typed.length >= 2 && !typed.every((w) => words(accountName).includes(w));
  const ready = bvn.length === 11 && firstName.trim() && lastName.trim() && bank && accountNumber.length === 10 && selfie && consent && !busy;

  async function submit() {
    if (!selfie || !bank) return;
    setBusy(true);
    setError("");

    // The reply can be lost (a phone that switched apps while waiting): ask the server now and then, and when the tab is back.
    let done = false;
    const recover = () => {
      if (done) return;
      getCheck()
        .then((c) => {
          if (!done && (c.state === "checking" || c.state === "passed")) {
            done = true;
            onStarted(c);
          }
        })
        .catch(() => undefined);
    };
    const timer = window.setInterval(recover, 5000);
    const onVisible = () => document.visibilityState === "visible" && recover();
    document.addEventListener("visibilitychange", onVisible);

    try {
      const c = await submitCheck({ bvn, firstName, lastName, bankCode: bank.code, accountNumber }, selfie);
      if (!done) {
        done = true;
        onStarted(c);
      }
    } catch (e) {
      if (!done) {
        setError(e instanceof VerifyError ? e.message : "Something went wrong. Please try again.");
        setBusy(false);
      }
    } finally {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-extrabold tracking-[-0.01em]">Confirm it&apos;s you and where to pay you</h2>
        <p className="mt-1 text-sm text-muted">Your bank checks your BVN against your bank account, then our team looks at your selfie.</p>
      </div>

      <div>
        <label htmlFor="pk-bvn" className="mb-1.5 block text-sm font-semibold">Bank Verification Number (BVN)</label>
        <input id="pk-bvn" inputMode="numeric" autoComplete="off" maxLength={11} placeholder="11 digits" value={bvn} onChange={(e) => setBvn(e.target.value.replace(/\D/g, "").slice(0, 11))} className={cn(input, "tracking-[0.08em] tabular-nums placeholder:tracking-normal")} />
        <p className="mt-1.5 text-xs text-subtle">Dial *565*0# on the phone number linked to your bank to get your BVN.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pk-first" className="mb-1.5 block text-sm font-semibold">First name</label>
          <input id="pk-first" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="pk-last" className="mb-1.5 block text-sm font-semibold">Last name</label>
          <input id="pk-last" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={input} />
        </div>
        <p className="-mt-2 text-xs text-subtle sm:col-span-2">Type your name exactly as it is on your BVN.</p>
      </div>

      <BankPicker banks={banks ?? []} value={bank} onChange={setBank} disabled={!banks} />

      <div>
        <label htmlFor="pk-account" className="mb-1.5 block text-sm font-semibold">Account number</label>
        <input id="pk-account" inputMode="numeric" autoComplete="off" maxLength={10} placeholder="10 digits" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))} className={cn(input, "tracking-[0.08em] tabular-nums placeholder:tracking-normal")} />
        <div className="mt-2 min-h-6 text-sm" aria-live="polite">
          {looking ? (
            <span className="flex items-center gap-2 text-muted">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
              Checking account…
            </span>
          ) : accountName ? (
            looksDifferent ? (
              <span className="font-medium text-danger-600">{accountName}: this doesn&apos;t look like the name you typed. It must be in your own name.</span>
            ) : (
              <span className="flex items-center gap-1.5 font-semibold text-brand-600">
                <ShieldCheck className="h-4 w-4" /> {accountName}
              </span>
            )
          ) : null}
        </div>
      </div>

      <div>
        <span className="block text-sm font-semibold">Take a selfie now</span>
        <p className="mb-3 mt-0.5 text-xs text-muted">
          With your camera, right now: saved photos can&apos;t be used.
          {hasBusiness ? " Once approved, this photo becomes the profile picture on your business page, so customers see who they're dealing with." : ""}
        </p>
        <SelfieCamera onChange={setSelfie} />
      </div>

      <label className="flex cursor-pointer gap-3 rounded-xl border border-line p-3.5 text-sm leading-relaxed text-ink-3">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-ink)]" />
        <span>
          I agree that {site.name} can check my BVN and bank account with the bank, and that its team can see my selfie to confirm it&apos;s me.{" "}
          {site.name} keeps only the last 4 digits of my BVN and my name, never the full number.
          {hasBusiness ? " I agree that my selfie becomes my business page's profile picture once approved." : " My selfie is kept privately."}
        </span>
      </label>

      {error ? <Alert>{error}</Alert> : null}

      <button type="button" disabled={!ready} onClick={submit} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-[15px] font-semibold text-white transition-colors hover:bg-ink-3 disabled:opacity-40">
        {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
        {busy ? "Sending…" : "Continue"}
      </button>
    </div>
  );
}
