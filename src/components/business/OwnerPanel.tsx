"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import type { MyBusiness, MyShop } from "@/lib/business";
import { useSession } from "@/lib/session";
import { getStatus, type VerificationStatus } from "@/lib/verification";
import { cn } from "@/lib/utils";
import { SubscriptionPanel } from "./SubscriptionPanel";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
const naira = new Intl.NumberFormat("en-NG");

const base = "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-semibold transition-colors";
const btn = `${base} border border-line-strong bg-card hover:bg-sand`;
const dark = `${base} bg-ink text-white hover:bg-ink-3`;

function Icon({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5 shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const icons = {
  edit: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Zm9.5-13.5 4 4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  portfolio: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m5 18 5-5 3 3 3-3 4 4" />
    </>
  ),
  packages: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5M12 12v9" />,
  ads: (
    <>
      <path d="M3 11.5V5a2 2 0 0 1 2-2h6.5L21 12.5 12.5 21 3 11.5Z" />
      <circle cx="8" cy="8" r="1.2" />
    </>
  ),
  bookings: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4m8-4v4m-7 8 2 2 4-4" />
    </>
  ),
  website: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 9h18M7 6.500h.01M10 6.500h.01" />
    </>
  ),
  studio: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="2.500" />
      <rect x="13" y="3" width="8" height="8" rx="2.500" />
      <rect x="3" y="13" width="8" height="8" rx="2.500" />
      <path d="M17 13v8M13 17h8" />
    </>
  ),
  services: <path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.5 2.5-3-3 2.5-2.5Z" />,
  wallet: (
    <>
      <path d="M4 7a2 2 0 0 1 2-2h11v4" />
      <rect x="4" y="7" width="17" height="13" rx="3" />
      <path d="M16 13.500h2" />
    </>
  ),
};

/** One shortcut: icon, name and a line on what's inside. No href: shown, but not clickable yet. */
/** `newTab` is for a tool that lives on its own address (the Studio). */
function Tile({ href, icon, label, hint, newTab, special }: { href?: string; icon: ReactNode; label: string; hint: string; newTab?: boolean; special?: boolean }) {
  const box = "flex h-full flex-col gap-3 rounded-2xl border border-line p-3.5 md:flex-row md:items-center";
  const body = (
    <>
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", special ? "bg-white/15 text-white" : href ? "bg-primary-soft text-primary" : "bg-sand text-subtle")}>
        <Icon>{icon}</Icon>
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm font-bold leading-tight", !href && "text-muted")}>{label}</span>
        <span className={cn("mt-0.5 block text-xs leading-snug", special ? "text-white/80" : "text-muted")}>{hint}</span>
      </span>
      {special ? (
        <span aria-hidden="true" className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-transform group-hover:translate-x-0.5 md:flex">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
      ) : null}
    </>
  );
  const linked = special
    ? cn(box, "group border-transparent bg-gradient-to-br from-brand-500 to-brand-400 text-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift")
    : cn(box, "bg-card transition-colors hover:border-brand-300 hover:bg-paper");
  return href && newTab ? (
    <a href={href} target="_blank" rel="noopener" className={linked}>
      {body}
    </a>
  ) : href ? (
    <Link href={href} className={linked}>
      {body}
    </Link>
  ) : (
    <div className={cn(box, "bg-paper")}>{body}</div>
  );
}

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
      {/* Who sees what, and the two main actions */}
      <div className="flex flex-col gap-4 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 className="text-base font-extrabold tracking-[-0.01em] sm:text-lg">Manage your business</h2>
          <p className="mt-0.5 text-sm text-muted">
            {sub?.adsHidden ? "Customers can't see your page or ads right now. Renew below to show them again." : "Only you can see this panel."}
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
          <Link href="/account/business/edit" className={btn}>
            <Icon className="h-4 w-4">{icons.edit}</Icon>
            Edit page
          </Link>
          <Link href="/sell" className={dark}>
            <Icon className="h-4 w-4">{icons.plus}</Icon>
            Post an ad
          </Link>
        </div>
      </div>

      {/* Shortcuts */}
      <div className={cn("grid grid-cols-2 gap-2.5 p-4 sm:gap-3 sm:p-5", services === "active" ? "sm:grid-cols-3 lg:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1" : "sm:grid-cols-4")}>
        {services === "active" ? <Tile href="/account/bookings" icon={icons.bookings} label="Booking requests" hint="Jobs from customers" /> : null}
        <Tile href="/account/ads" icon={icons.ads} label="Your ads" hint="Edit, pause or remove" />
        <Tile href="/account/portfolio" icon={icons.portfolio} label="Portfolio" hint="Show your past work" />
        <Tile href="/studio" newTab special icon={icons.studio} label="Studio" hint="Websites, galleries and more" />
        {services === "active" ? (
          <Tile href="/account/packages" icon={icons.packages} label="Packages" hint="Fixed-price offers" />
        ) : services === "pending" ? (
          <Tile icon={icons.services} label="Services being checked" hint="Our team is reviewing them" />
        ) : (
          // Selling items and offering services can go together: a shoe shop that also mends shoes.
          <Tile
            href="/account/business/services"
            icon={icons.services}
            label={services === "rejected" ? "Send services again" : "Offer services"}
            hint="Get booked for jobs too"
          />
        )}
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

        <GetPaid verified={!!(user?.isVerified || pay?.isVerified)} pay={pay} wide={!sub} />
      </div>

      {sub && renewOpen ? (
        <div id="renew" className="scroll-mt-24 border-t border-line bg-paper p-4 sm:p-5">
          <SubscriptionPanel sub={sub} onChanged={load} />
        </div>
      ) : null}
    </section>
  );
}

/** Where they are with getting paid, and the one thing to do next. */
function GetPaid({ verified, pay, wide }: { verified: boolean; pay: VerificationStatus | null; wide: boolean }) {
  const pending = !verified && pay?.identity?.status === "pending";
  const rejected = !verified && !pending && pay?.identity?.status === "rejected";

  const view = verified
    ? { title: "Verified", text: "Payments for jobs and Buy now orders go to your bank account.", action: "Bank account", style: btn }
    : pending && pay?.payoutAccount
      ? { title: "Our team is checking", text: "Your BVN and selfie passed our checks. We'll email you once a person on our team confirms, usually within a working day.", action: "See details", style: btn }
      : pending
        ? { title: "Add your bank account", text: "Your BVN and selfie passed our checks. Add the bank account we should pay into while our team confirms.", action: "Add bank account", style: dark }
        : {
            title: rejected ? "Please try again" : "Set up payments to get paid",
            text:
              pay?.identity?.status === "rejected" && pay.identity.reason
                ? pay.identity.reason
                : "Verify with your BVN and a quick selfie, and add your bank account, to take payments for jobs and Buy now orders. Your selfie becomes this page's profile picture.",
            action: rejected ? "Try again" : "Set up payments",
            style: dark,
          };

  return (
    <div className={cn("flex flex-col gap-3 px-4 py-4 sm:px-5", wide && "bg-paper sm:flex-row sm:items-center sm:gap-4")}>
      <div className="flex min-w-0 flex-1 gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", verified ? "bg-primary-soft text-primary" : "bg-amber-500/15 text-amber-600")}>
          {verified ? <ShieldCheck className="h-5 w-5" /> : <Icon>{icons.wallet}</Icon>}
        </span>
        <div className="min-w-0">
          <p className={cn("text-sm font-bold", verified && "text-brand-700")}>{view.title}</p>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-muted sm:text-[13px]">{view.text}</p>
        </div>
      </div>
      <Link href="/verify" className={cn(view.style, "shrink-0", !wide && "self-start")}>
        {view.action}
      </Link>
    </div>
  );
}
