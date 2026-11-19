"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import type { MyBusiness } from "@/lib/business";
import { useSessionStatus } from "@/lib/session";
import { BusinessForm } from "./BusinessForm";
import { BusinessIntro } from "./BusinessIntro";

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" });
/**
 * Account → Business account: apply, or see how the request is going. Once approved, the business
 * is managed from its own page (/shops/{slug}), so approved owners are sent there.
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
  // ?as=professional does the same for professionals.
  const as = useSearchParams().get("as");
  const startAs = as === "artisan" || as === "professional" ? as : null;
  const asArtisan = startAs !== null;
  const here = `/account/business${startAs ? `?as=${startAs}` : ""}`;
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

  // Approved businesses are managed from their own business page (the owner sees their tools
  // there). "Become an artisan" goes to the short services form instead, if they don't offer any yet.
  const approved = data?.shop?.status === "active" ? data.shop : null;
  useEffect(() => {
    if (!approved) return;
    if (asArtisan && approved.servicesStatus !== "active" && approved.servicesStatus !== "pending") {
      router.replace("/account/business/services");
      return;
    }
    // Renewal emails link here: open the renewal on the page when it's due.
    const due = approved.subscription && approved.subscription.state !== "active";
    router.replace(`/shops/${approved.slug}${due ? "#renew" : ""}`);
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
  if (!data || approved)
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
        <BusinessForm previous={shop} initialKind={startAs ?? undefined} onDone={() => void load().then(() => window.scrollTo({ top: 0, behavior: "smooth" }))} />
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
