"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { refreshSession, useSessionStatus } from "@/lib/session";
import type { MyBusiness, MyShop } from "@/lib/business";
import { modeShort } from "@/lib/trades";
import { appendArtisan, ArtisanFields, artisanValue, checkArtisan, type ArtisanValue } from "./ArtisanFields";

type Errors = Partial<Record<string, string>>;

/** What the business offers, as a short line: "Shoemaker / cobbler, Tailor · Visit their place, Drop off". */
function summary(shop: MyShop): string {
  const a = shop.artisan;
  if (!a) return "";
  const trades = [a.trade, ...a.extraTrades].filter((t) => t !== null).map((t) => t.name).join(", ");
  return `${trades} · ${a.modes.map((m) => modeShort[m]).join(", ")}`;
}

/**
 * An approved business becomes an artisan too: it keeps selling, and also shows among artisans
 * so customers can book it. Name, address and photos are already on file, so this only asks
 * about the services. Staff check them before they show.
 */
export function ServicesForm() {
  const session = useSessionStatus();
  const router = useRouter();
  const [shop, setShop] = useState<MyShop | null>(null);
  const [failed, setFailed] = useState(false);
  const [svc, setSvc] = useState<ArtisanValue>(() => artisanValue(null));
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (session === "guest") {
      router.replace(`/login?next=${encodeURIComponent("/account/business/services")}`);
      return;
    }
    if (session !== "authenticated") return;
    let current = true;
    fetch("/api/me/business", { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ data: MyBusiness }>) : Promise.reject()))
      .then(({ data }) => {
        if (!current) return;
        // Not an approved business yet: the full business form (as an artisan) is the way in.
        if (!data.shop || data.shop.status !== "active") {
          router.replace("/account/business?as=artisan");
          return;
        }
        setShop(data.shop);
        if (data.shop.servicesStatus === "rejected") setSvc(artisanValue(data.shop.artisan));
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [session, router]);

  async function submit() {
    const e = checkArtisan(svc);
    setErrors(e);
    if (Object.keys(e).length) {
      window.requestAnimationFrame(() => document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    const body = new FormData();
    appendArtisan(body, svc);
    setSending(true);
    try {
      const res = await fetch("/api/me/business/services", { method: "POST", body, headers: { Accept: "application/json" } });
      const json = (await res.json().catch(() => ({}))) as { data?: MyShop; message?: string; errors?: Record<string, string[]> };
      if (!res.ok || !json.data) {
        const next: Errors = {};
        for (const [k, v] of Object.entries(json.errors ?? {})) next[k.split(".")[0]] = v[0];
        if (!Object.keys(next).length) next.form = json.message ?? "We couldn't send your services. Please try again.";
        setErrors(next);
        return;
      }
      setShop(json.data);
      void refreshSession();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  }

  const wrap = (children: React.ReactNode) => <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">{children}</div>;

  if (failed) return wrap(<p className="text-sm text-danger-600">We couldn&apos;t load your business. Please refresh to try again.</p>);
  if (!shop) return wrap(<p className="text-sm text-muted">Loading…</p>);

  const heading = (
    <div className="mb-6">
      <Link href={`/shops/${shop.slug}`} className="text-sm text-muted hover:text-ink">
        ← {shop.name}
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Offer your services</h1>
      <p className="mt-1 text-sm text-muted">
        Keep selling as you do now, and also get hired for your skills: as an artisan, a professional, or both. For example, a shoe shop that also mends shoes, or a phone shop that also builds websites.
      </p>
    </div>
  );

  if (shop.servicesStatus === "pending" || shop.servicesStatus === "active") {
    const live = shop.servicesStatus === "active";
    return wrap(
      <>
        {heading}
        <div className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
          <p className="text-lg font-extrabold">{live ? "Your services are live" : "We're checking your services"}</p>
          <p className="mt-1 text-sm text-muted">
            {live
              ? "Customers can find you on Hire and send you booking requests."
              : "Usually within a working day. We'll email you as soon as it's done. You can keep selling as normal."}
          </p>
          <p className="mt-4 rounded-xl bg-sand px-4 py-3 text-sm font-medium">{summary(shop)}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/shops/${shop.slug}`} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
              View your business page
            </Link>
            {live ? (
              <Link href="/account/bookings" className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold">
                Booking requests
              </Link>
            ) : null}
          </div>
        </div>
      </>,
    );
  }

  return wrap(
    <>
      {heading}
      {shop.servicesStatus === "rejected" ? (
        <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-ink-3">
          <p className="font-bold text-ink">Your services weren&apos;t approved</p>
          <p className="mt-0.5">{shop.servicesReason ?? "Please check them and send them again."}</p>
        </div>
      ) : null}

      <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
        <h2 className="text-lg font-extrabold tracking-[-0.01em]">Your services</h2>
        <p className="mt-0.5 text-sm text-muted">Your name, address and photos stay as they are.</p>
        <div className="mt-5 space-y-5">
          <ArtisanFields value={svc} onChange={setSvc} errors={errors} />
        </div>
      </section>

      {errors.form ? (
        <p role="alert" className="mt-5 rounded-2xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger-600">
          {errors.form}
        </p>
      ) : null}

      <div className="mt-6">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={sending}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-ink px-8 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-60 sm:w-auto"
        >
          {sending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
          {sending ? "Sending…" : "Send for review"}
        </button>
        <p className="mt-2 text-xs text-muted">Our team checks new services, usually within a working day.</p>
      </div>
    </>,
  );
}
