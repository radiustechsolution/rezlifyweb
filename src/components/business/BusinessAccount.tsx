"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "@/components/ui/Badge";
import type { MyBusiness, MyShop } from "@/lib/business";
import { useSessionStatus } from "@/lib/session";
import { BusinessForm } from "./BusinessForm";
import { BusinessIntro } from "./BusinessIntro";
import { SubscriptionPanel } from "./SubscriptionPanel";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
/**
 * Account → Business account: apply, see the review status, or (once approved) manage it.
 * Wrapped in Suspense here (it reads ?as=artisan), so any page can use it as it is.
 */
export function BusinessAccount() {
  return (
    <Suspense fallback={null}>
      <BusinessAccountInner />
    </Suspense>
  );
}

function BusinessAccountInner() {
  const status = useSessionStatus();
  const router = useRouter();
  // "Become an artisan" links here with ?as=artisan: skip the intro and start the form as an artisan.
  const asArtisan = useSearchParams().get("as") === "artisan";
  const here = `/account/business${asArtisan ? "?as=artisan" : ""}`;
  const [data, setData] = useState<MyBusiness | null>(null);
  const [failed, setFailed] = useState(false);
  const [applying, setApplying] = useState(asArtisan);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/me/business", { headers: { Accept: "application/json" }, cache: "no-store" });
      if (res.status === 401) {
        router.replace(`/login?next=${encodeURIComponent(here)}`);
        return;
      }
      if (!res.ok) throw new Error();
      setData(((await res.json()) as { data: MyBusiness }).data);
    } catch {
      setFailed(true);
    }
  }, [router, here]);

  useEffect(() => {
    if (status === "guest") router.replace(`/login?next=${encodeURIComponent(here)}`);
    if (status === "authenticated") void load();
  }, [status, load, router, here]);

  // "Become an artisan" from an approved business: its page if it already offers services,
  // otherwise the short form to add them (it doesn't need to apply again).
  const approved = data?.shop?.status === "active" ? data.shop : null;
  useEffect(() => {
    if (!asArtisan || !approved) return;
    router.replace(approved.servicesStatus === "active" ? `/shops/${approved.slug}` : "/account/business/services");
  }, [asArtisan, approved, router]);

  if (failed) {
    return (
      <div className="container-x py-6 sm:py-10"><div className="mx-auto max-w-2xl rounded-2xl border border-line bg-card p-6 text-center">
        <p className="font-semibold">We couldn&apos;t load your business account.</p>
        <button type="button" onClick={() => void load()} className="mt-4 h-11 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Try again
        </button>
      </div>
      </div>
    );
  }
  if (!data || (asArtisan && approved))
    return (
      <div className="container-x py-6 sm:py-10">
        <span className="skeleton mx-auto block h-72 max-w-2xl rounded-2xl" />
      </div>
    );

  const { shop } = data;
  const heading = (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Business account</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{shop ? shop.name : "Sell as a business"}</h1>
    </div>
  );

  // Under review
  if (shop?.status === "pending") {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">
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
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">
        {heading}
        <section className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
          <p className="flex items-center gap-2 font-bold text-brand-700">
            <ShieldCheck className="h-5 w-5" />
            {shop.subscription?.adsHidden ? "Your business account needs renewing" : "Your business account is active"}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {!shop.subscription?.adsHidden ? (
              <Link href={`/shops/${shop.slug}`} className="inline-flex h-11 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
                View your business page
              </Link>
            ) : null}
            <Link href="/account/business/edit" className="inline-flex h-11 items-center justify-center rounded-[10px] border border-line-strong px-5 text-sm font-semibold">
              Edit business
            </Link>
            <Link href="/sell" className="inline-flex h-11 items-center justify-center rounded-[10px] border border-line-strong px-5 text-sm font-semibold">
              Post an ad
            </Link>
          </div>
          {shop.pendingChanges ? (
            <p className="mt-4 rounded-xl bg-amber-500/10 px-4 py-2.5 text-sm text-ink-3">
              Changes waiting for our team: {shop.pendingChanges.items.map((i) => i.label.toLowerCase()).join(", ")}.{" "}
              <Link href="/account/business/edit" className="font-semibold underline underline-offset-4">
                See them
              </Link>
            </p>
          ) : shop.changesRejected ? (
            <p className="mt-4 rounded-xl bg-amber-500/10 px-4 py-2.5 text-sm text-ink-3">
              Your last changes weren&apos;t approved: {shop.changesRejected.reason}{" "}
              <Link href="/account/business/edit" className="font-semibold underline underline-offset-4">
                Edit business
              </Link>
            </p>
          ) : null}
        </section>
        <ServicesCard shop={shop} />
        {shop.subscription ? (
          <div className="mt-4">
            <SubscriptionPanel sub={shop.subscription} onChanged={load} />
          </div>
        ) : null}
      </div>
    );
  }

  if (shop?.status === "suspended") {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">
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
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">
        {heading}
        {shop?.status === "rejected" ? (
          <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-ink-3">
            <p className="font-bold text-ink">Your request wasn&apos;t approved</p>
            <p className="mt-0.5">{shop.rejectionReason ?? "Please check your details and photos, then send it again."}</p>
          </div>
        ) : null}
        <BusinessForm previous={shop} initialKind={asArtisan ? "artisan" : undefined} onDone={() => void load().then(() => window.scrollTo({ top: 0, behavior: "smooth" }))} />
      </div>
    );
  }

  return (
    <BusinessIntro
      onStart={() => {
        setApplying(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />
  );
}

/** Approved businesses: offer services too (be found among artisans), or see how that's going. */
function ServicesCard({ shop }: { shop: MyShop }) {
  const a = shop.artisan;
  const trades = a ? [a.trade, ...a.extraTrades].filter((t) => t !== null).map((t) => t.name).join(", ") : "";
  const status = shop.servicesStatus;

  return (
    <section className="mt-4 rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
      {status === "active" ? (
        <>
          <p className="font-bold">Services: {trades}</p>
          <p className="mt-1 text-sm text-muted">You show among artisans, and customers can book you.</p>
          <Link href="/account/bookings" className="mt-4 inline-flex h-11 items-center rounded-[10px] border border-line-strong px-5 text-sm font-semibold">
            Booking requests
          </Link>
        </>
      ) : status === "pending" ? (
        <>
          <p className="font-bold">We&apos;re checking your services</p>
          <p className="mt-1 text-sm text-muted">{trades}. Usually within a working day. We&apos;ll email you.</p>
        </>
      ) : (
        <>
          <p className="font-bold">{status === "rejected" ? "Your services weren't approved" : "Do you also offer a service?"}</p>
          <p className="mt-1 text-sm text-muted">
            {status === "rejected"
              ? shop.servicesReason ?? "Please check them and send them again."
              : "Repairs, sewing, installing, styling… Add your services to show among artisans and get booked, while you keep selling."}
          </p>
          <Link href="/account/business/services" className="mt-4 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
            {status === "rejected" ? "Send services again" : "Become an artisan"}
          </Link>
        </>
      )}
    </section>
  );
}
