"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import type { MyBusiness, MyShop } from "@/lib/business";
import { useSession } from "@/lib/session";
import { getStatus, type VerificationStatus } from "@/lib/verification";
import { cn } from "@/lib/utils";
import { SubscriptionPanel } from "./SubscriptionPanel";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
const naira = new Intl.NumberFormat("en-NG");

const btn = "inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3.5 text-xs font-semibold hover:bg-sand";
const dark = "inline-flex h-9 items-center rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-white hover:bg-ink-3";

/**
 * The owner's control centre, shown on their own business page (nobody else sees it):
 * quick actions, changes waiting for our team, services, the business account's paid time
 * and renewal, and getting paid (verification and bank account).
 */
export function OwnerPanel() {
  const user = useSession();
  const [shop, setShop] = useState<MyShop | null>(null);
  const [failed, setFailed] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [pay, setPay] = useState<VerificationStatus | null>(null);

  // Where they are with getting paid (BVN + selfie, bank account, our team's check).
  useEffect(() => {
    getStatus()
      .then(setPay)
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/me/business", { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!res.ok) throw new Error();
      setShop(((await res.json()) as { data: MyBusiness }).data.shop);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // "Renew" links point here (#renew): open the renewal straight away.
  useEffect(() => {
    if (shop && window.location.hash === "#renew") {
      setRenewOpen(true);
      window.setTimeout(() => document.getElementById("renew")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }, [shop]);

  if (failed) {
    return (
      <div className="mt-4 rounded-2xl border border-line bg-card px-4 py-3 text-sm">
        We couldn&apos;t load your business tools.{" "}
        <button type="button" onClick={() => void load()} className="font-semibold underline underline-offset-4">
          Try again
        </button>
      </div>
    );
  }
  if (!shop) return <span className="skeleton mt-4 block h-24 rounded-2xl" />;

  const sub = shop.subscription;
  const needsAction = !!sub && sub.state !== "active";
  const services = shop.servicesStatus;

  return (
    <section aria-label="Manage your business" className="mt-4 overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      {/* Who sees what, and the main actions */}
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-sm">
          <span className="font-bold">This is your business page.</span>{" "}
          <span className="text-ink-3">
            {sub?.adsHidden ? "Customers can't see it or your ads right now. Renew below to show them again." : "This panel is only for you; customers see the rest."}
          </span>
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href="/account/business/edit" className={dark}>
            Edit page
          </Link>
          <Link href="/account/portfolio" className={btn}>
            Portfolio
          </Link>
          <Link href="/account/website" className={btn}>
            Webpage
          </Link>
          {services === "active" ? (
            <Link href="/account/packages" className={btn}>
              Packages
            </Link>
          ) : null}
          <Link href="/account/ads" className={btn}>
            Manage your ads
          </Link>
          <Link href="/sell" className={btn}>
            Post an ad
          </Link>
          {services === "active" ? (
            <Link href="/account/bookings" className={btn}>
              Booking requests
            </Link>
          ) : services === "pending" ? (
            <span className={cn(btn, "cursor-default text-muted hover:bg-card")}>Services being checked</span>
          ) : (
            // Selling items and offering services can go together: a shoe shop that also mends shoes.
            <Link href="/account/business/services" className={btn}>
              {services === "rejected" ? "Send services again" : "Offer services"}
            </Link>
          )}
        </div>
      </div>

      {shop.pendingChanges ? (
        <p className="border-t border-line bg-amber-500/10 px-4 py-2.5 text-sm text-ink-3 sm:px-5">
          Waiting for our team: {shop.pendingChanges.items.map((i) => i.label.toLowerCase()).join(", ")}. Your page keeps the current details until then.{" "}
          <Link href="/account/business/edit" className="font-semibold underline underline-offset-4">
            See them
          </Link>
        </p>
      ) : shop.changesRejected ? (
        <p className="border-t border-line bg-amber-500/10 px-4 py-2.5 text-sm text-ink-3 sm:px-5">
          Your last changes weren&apos;t approved{shop.changesRejected.reason ? `: ${shop.changesRejected.reason}` : "."}{" "}
          <Link href="/account/business/edit" className="font-semibold underline underline-offset-4">
            Edit page
          </Link>
        </p>
      ) : null}
      {services === "rejected" && shop.servicesReason ? (
        <p className="border-t border-line bg-amber-500/10 px-4 py-2.5 text-sm text-ink-3 sm:px-5">Your services weren&apos;t approved: {shop.servicesReason}</p>
      ) : null}

      {/* Paid time (only while business accounts are paid), and getting paid */}
      <div className={cn("grid border-t border-line", sub && "sm:grid-cols-2")}>
        {sub ? (
          <div className="border-b border-line px-4 py-4 sm:border-b-0 sm:border-r sm:px-5">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">Business account</p>
            <p className={cn("mt-1 font-bold", needsAction && "text-amber-900")}>
              {sub.state === "lapsed"
                ? "Ended: your ads are hidden"
                : sub.state === "grace"
                  ? `Ended: ads hidden after ${dateFmt.format(new Date(sub.graceEndsAt))}`
                  : sub.isFreePeriod
                    ? `Free until ${dateFmt.format(new Date(sub.endsAt))}`
                    : `Active until ${dateFmt.format(new Date(sub.endsAt))}`}
            </p>
            <p className="mt-0.5 text-sm text-muted">
              ₦{naira.format(sub.renewal.feeNaira)} every {sub.renewal.periodMonths} months
              {sub.pendingRequest ? " · we're confirming your payment" : ""}
            </p>
            <button type="button" onClick={() => setRenewOpen((o) => !o)} className={cn("mt-3", needsAction ? dark : btn)}>
              {renewOpen ? "Hide" : needsAction ? "Renew now" : "Renew early"}
            </button>
          </div>
        ) : null}

        <div className="px-4 py-4 sm:px-5">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">Get paid</p>
          {user?.isVerified || pay?.isVerified ? (
            <>
              <p className="mt-1 flex items-center gap-1.5 font-bold text-brand-700">
                <ShieldCheck className="h-4 w-4" />
                Verified
              </p>
              <p className="mt-0.5 text-sm text-muted">Payments for jobs and Buy now orders go to your bank account.</p>
              <Link href="/verify" className={cn("mt-3", btn)}>
                Bank account
              </Link>
            </>
          ) : pay?.identity?.status === "pending" ? (
            <>
              <p className="mt-1 font-bold">{pay.payoutAccount ? "Our team is checking" : "Add your bank account"}</p>
              <p className="mt-0.5 text-sm text-muted">
                {pay.payoutAccount
                  ? "Your BVN and selfie passed our checks. We'll email you once a person on our team confirms, usually within a working day."
                  : "Your BVN and selfie passed our checks. Add the bank account we should pay into while our team confirms."}
              </p>
              <Link href="/verify" className={cn("mt-3", pay.payoutAccount ? btn : dark)}>
                {pay.payoutAccount ? "See details" : "Add bank account"}
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 font-bold">{pay?.identity?.status === "rejected" ? "Please try again" : "Not set up yet"}</p>
              <p className="mt-0.5 text-sm text-muted">
                {pay?.identity?.status === "rejected" && pay.identity.reason
                  ? pay.identity.reason
                  : "Verify with your BVN and a quick selfie, and add your bank account, to take payments for jobs and Buy now orders. Your selfie becomes this page's profile picture."}
              </p>
              <Link href="/verify" className={cn("mt-3", dark)}>
                {pay?.identity?.status === "rejected" ? "Try again" : "Set up payments"}
              </Link>
            </>
          )}
        </div>
      </div>

      {sub && renewOpen ? (
        <div id="renew" className="scroll-mt-24 border-t border-line bg-paper p-4 sm:p-5">
          <SubscriptionPanel sub={sub} onChanged={load} />
        </div>
      ) : null}
    </section>
  );
}
