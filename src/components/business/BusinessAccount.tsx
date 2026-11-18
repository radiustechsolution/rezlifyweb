"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import type { MyBusiness } from "@/lib/business";
import { useSessionStatus } from "@/lib/session";
import { BusinessForm } from "./BusinessForm";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
const naira = new Intl.NumberFormat("en-NG");

function Perk({ title, body }: { title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 text-brand-500">
        <ShieldCheck className="h-4 w-4" />
      </span>
      <span className="text-sm">
        <span className="font-semibold text-ink">{title}</span>
        <span className="block text-muted">{body}</span>
      </span>
    </li>
  );
}

/** Account → Business account: apply, see the review status, or (once approved) manage it. */
export function BusinessAccount() {
  const status = useSessionStatus();
  const router = useRouter();
  const [data, setData] = useState<MyBusiness | null>(null);
  const [failed, setFailed] = useState(false);
  const [applying, setApplying] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/me/business", { headers: { Accept: "application/json" }, cache: "no-store" });
      if (res.status === 401) {
        router.replace(`/login?next=${encodeURIComponent("/account/business")}`);
        return;
      }
      if (!res.ok) throw new Error();
      setData(((await res.json()) as { data: MyBusiness }).data);
    } catch {
      setFailed(true);
    }
  }, [router]);

  useEffect(() => {
    if (status === "guest") router.replace(`/login?next=${encodeURIComponent("/account/business")}`);
    if (status === "authenticated") void load();
  }, [status, load, router]);

  if (failed) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        <p className="font-semibold">We couldn&apos;t load your business account.</p>
        <button type="button" onClick={() => void load()} className="mt-4 h-11 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Try again
        </button>
      </div>
    );
  }
  if (!data) return <span className="skeleton block h-72 rounded-2xl" />;

  const { shop, pricing } = data;
  const heading = (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Business account</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{shop ? shop.name : "Sell as a business"}</h1>
    </div>
  );

  // Under review
  if (shop?.status === "pending") {
    return (
      <div>
        {heading}
        <section className="rounded-[20px] border border-line bg-card p-6 text-center shadow-[var(--shadow-card)]">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sand text-ink-3">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 7.5V12l3 2" />
            </svg>
          </span>
          <h2 className="mt-4 text-lg font-extrabold">We&apos;re checking your business</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
            Sent {shop.submittedAt ? dateFmt.format(new Date(shop.submittedAt)) : "recently"}. Our team checks every business by hand, usually within 1–2
            working days. We&apos;ll email you as soon as it&apos;s done. You can keep selling as normal.
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {shop.photos.slice(0, 5).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} src={p.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
            ))}
          </div>
        </section>
      </div>
    );
  }

  // Approved
  if (shop?.status === "active") {
    return (
      <div>
        {heading}
        <section className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
          <p className="flex items-center gap-2 font-bold text-brand-700">
            <ShieldCheck className="h-5 w-5" /> Your business account is active
          </p>
          {shop.subscriptionEndsAt ? (
            <p className="mt-2 text-sm text-muted">Active until {dateFmt.format(new Date(shop.subscriptionEndsAt))}.</p>
          ) : null}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Link href={`/shops/${shop.slug}`} className="inline-flex h-11 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
              View your business page
            </Link>
            <Link href="/sell" className="inline-flex h-11 items-center justify-center rounded-[10px] border border-line-strong px-5 text-sm font-semibold">
              Post an ad
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (shop?.status === "suspended") {
    return (
      <div>
        {heading}
        <section className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
          <p className="font-bold">This business account is suspended</p>
          <p className="mt-1 text-sm text-muted">Please contact support if you think this is a mistake.</p>
          <Link href="/contact" className="mt-4 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
            Contact us
          </Link>
        </section>
      </div>
    );
  }

  // Not applied yet, or rejected: show the form (with an intro, or the reason)
  if (shop?.status === "rejected" || applying) {
    return (
      <div>
        {heading}
        {shop?.status === "rejected" ? (
          <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-ink-3">
            <p className="font-bold text-ink">Your request wasn&apos;t approved</p>
            <p className="mt-0.5">{shop.rejectionReason ?? "Please check your details and photos, then send it again."}</p>
          </div>
        ) : null}
        <BusinessForm previous={shop} onDone={() => void load().then(() => window.scrollTo({ top: 0, behavior: "smooth" }))} />
      </div>
    );
  }

  return (
    <div>
      {heading}
      <section className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
        <p className="text-[15px] text-ink-3">
          Have a shop or business? Get a business page on Rezlify with your shop photos, address and a map, and show buyers you&apos;re a real business.
        </p>
        <ul className="mt-5 space-y-3">
          <Perk title="Your own business page" body="Shop photos, opening hours, directions and all your ads in one place." />
          <Perk title="A business badge on your ads" body="Buyers see your business name on every ad." />
          <Perk title="Checked by our team" body="Every business is checked by hand, so buyers trust you more." />
        </ul>
        <div className="mt-5 rounded-2xl bg-sand px-4 py-3 text-sm">
          <span className="font-bold">
            {pricing.trialMonths > 0 ? `Free for ${pricing.trialMonths} months` : "Paid plan"}
          </span>
          {pricing.feeNaira > 0 ? (
            <span className="text-muted">
              {" "}
              {pricing.trialMonths > 0 ? "after approval, then" : ""} ₦{naira.format(pricing.feeNaira)} every {pricing.periodMonths} months.
            </span>
          ) : null}
        </div>
        <p className="mt-4 text-sm text-muted">
          You&apos;ll need 3 to 10 photos of your shop (including the front), your address, and your CAC certificate if you have one.
        </p>
        <button type="button" onClick={() => setApplying(true)} className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-ink text-[15px] font-semibold text-white">
          Start
        </button>
      </section>
    </div>
  );
}
