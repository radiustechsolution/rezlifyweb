"use client";

import { useCallback, useEffect, useState } from "react";
import { statusFor, type Order } from "@/lib/orders";
import { POLICY_TITLES, type PolicyKey } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { Icon, Img, btnClass, naira, serif, useStore } from "./kit";

/** A store's simple pages: its policies, and Track order. */

const wrap = "mx-auto w-full max-w-[1100px] px-4 @3xl:px-10";

function PageTitle({ kicker, title }: { kicker: string; title: string }) {
  const { look, links } = useStore();
  return (
    <div>
      <p className="text-[12px] text-[var(--st-muted)]">
        <a href={links.home} className="hover:text-[var(--st-ink)]">
          Home
        </a>
        <span className="mx-2">/</span>
        {kicker}
      </p>
      <h1 className={cn("mt-4 text-[var(--st-ink)]", look === "boutique" ? cn(serif, "text-[40px] leading-none @3xl:text-6xl") : look === "mega" ? "text-2xl font-bold @3xl:text-3xl" : "text-3xl font-semibold tracking-[-0.02em] @3xl:text-[44px]")}>{title}</h1>
    </div>
  );
}

/* --------------------------------- policies --------------------------------- */

export function PolicyView({ policy }: { policy: PolicyKey }) {
  const { content, look, links } = useStore();
  const text = content.store?.policyText?.[policy] ?? content.store?.policies?.[policy] ?? "";

  return (
    <main className={cn("pb-24", look === "mega" ? "pt-6" : "pt-10 @3xl:pt-14")}>
      <div className={cn(wrap, "grid gap-10 @5xl:grid-cols-[220px_minmax(0,1fr)]")}>
        <nav className={cn("order-2 @5xl:order-1", look === "mega" && "@5xl:rounded-xl @5xl:bg-[var(--st-surface)] @5xl:p-3")}>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-muted)]">Help</p>
          <ul className="space-y-1">
            {(Object.keys(POLICY_TITLES) as PolicyKey[]).map((k) => (
              <li key={k}>
                <a href={links.page(`policies/${k}`)} className={cn("block py-1.5 text-[15px]", k === policy ? "font-semibold text-[var(--st-ink)]" : "text-[var(--st-muted)] hover:text-[var(--st-ink)]")}>
                  {POLICY_TITLES[k]}
                </a>
              </li>
            ))}
            <li>
              <a href={links.page("track")} className="block py-1.5 text-[15px] text-[var(--st-muted)] hover:text-[var(--st-ink)]">
                Track an order
              </a>
            </li>
          </ul>
        </nav>
        <article className={cn("order-1 min-w-0 @5xl:order-2", look === "mega" && "rounded-xl bg-[var(--st-surface)] p-5 @3xl:p-8")}>
          <PageTitle kicker="Help" title={POLICY_TITLES[policy]} />
          <div className="mt-8 max-w-2xl whitespace-pre-line break-words text-[16px] leading-[1.75] text-[var(--st-ink)]/85">{text}</div>
          <p className="mt-10 flex items-start gap-2 border-t border-[var(--st-line)] pt-6 text-[13px] text-[var(--st-muted)]">
            <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0" />
            Every order is paid through Rezlify, which holds the money until you confirm you&apos;ve received it. Rezlify&apos;s own terms also apply.
          </p>
        </article>
      </div>
    </main>
  );
}

/* -------------------------------- track order ------------------------------- */

const steps: { key: string; label: string }[] = [
  { key: "paid", label: "Paid" },
  { key: "handed_over", label: "On its way" },
  { key: "confirmed", label: "Received" },
];

function stepIndex(o: Order): number {
  if (o.status === "pending_payment") return -1;
  if (o.status === "paid") return 0;
  if (o.status === "handed_over" || o.status === "disputed") return 1;
  return 2;
}

/** Track order: a signed-in buyer's orders from this store, or one by its reference. */
export function TrackView() {
  const { look, site, rezlify } = useStore();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "signin" | "error">("loading");
  const [ref, setRef] = useState("");
  const [found, setFound] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const name = site.name ?? "";

  const query = useCallback(() => {
    const preview = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("preview") : null;
    return preview ? `?preview=${encodeURIComponent(preview)}` : "";
  }, []);

  useEffect(() => {
    if (!name) return;
    fetch(`/api/sites/${name}/orders${query()}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) return setState("signin");
        if (!r.ok) throw new Error();
        setOrders(((await r.json()) as { data: Order[] }).data);
        setState("ready");
      })
      .catch(() => setState("error"));
  }, [name, query]);

  async function find(e: React.FormEvent) {
    e.preventDefault();
    const clean = ref.trim().toUpperCase();
    if (clean.length < 4) return;
    setBusy(true);
    setError("");
    setFound(null);
    try {
      const r = await fetch(`/api/sites/${name}/orders/${encodeURIComponent(clean)}${query()}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      const body = (await r.json().catch(() => ({}))) as { data?: Order; message?: string };
      if (r.status === 401) setState("signin");
      else if (!r.ok || !body.data) setError(body.message ?? "We couldn't find that order.");
      else setFound(body.data);
    } catch {
      setError("No internet connection. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const signIn = typeof window !== "undefined" ? `${rezlify}/login?next=${encodeURIComponent(window.location.href)}` : `${rezlify}/login`;
  const onOwnDomain = typeof window !== "undefined" && !window.location.hostname.endsWith("rezlify.com") && !window.location.hostname.startsWith("localhost");
  const panel = look === "mega" ? "rounded-xl bg-[var(--st-surface)] p-5 @3xl:p-8" : "border border-[var(--st-line)] p-5 @3xl:p-8";

  return (
    <main className={cn("pb-24", look === "mega" ? "pt-6" : "pt-10 @3xl:pt-14")}>
      <div className={cn(wrap, "max-w-3xl")}>
        <PageTitle kicker="Track order" title="Track Your Order" />
        <p className="mt-4 text-[15px] text-[var(--st-muted)]">See where your order is. Your payment stays with Rezlify until you confirm it arrived.</p>

        {state === "signin" ? (
          <div className={cn("mt-8", panel)}>
            <p className="font-semibold text-[var(--st-ink)]">Sign in to see your orders</p>
            <p className="mt-1 text-sm text-[var(--st-muted)]">Use the Rezlify account you paid with.{onOwnDomain ? " Your orders are also on Rezlify under Account → Orders." : ""}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {onOwnDomain ? (
                <a href={`${rezlify}/account/orders`} className={cn(btnClass(look, "solid"), "w-auto px-7")}>
                  My orders on Rezlify
                </a>
              ) : (
                <a href={signIn} className={cn(btnClass(look, "solid"), "w-auto px-7")}>
                  Sign in
                </a>
              )}
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={find} className={cn("mt-8", panel)}>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-muted)]" htmlFor="track-ref">
                Order reference
              </label>
              <div className="mt-2.5 flex gap-2">
                <input id="track-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. RZ-7KQ2M9" maxLength={20} autoCapitalize="characters" className={cn("h-12 min-w-0 flex-1 border border-[var(--st-line)] bg-transparent px-4 font-mono text-[15px] uppercase text-[var(--st-ink)] outline-none placeholder:normal-case placeholder:font-sans focus:border-[var(--st-ink)]", look === "mega" && "rounded-lg")} />
                <button type="submit" disabled={busy || ref.trim().length < 4} className={cn(btnClass(look, "solid"), "w-auto px-6 disabled:opacity-50")}>
                  {busy ? "Finding…" : "Track"}
                </button>
              </div>
              <p className="mt-2 text-[12px] text-[var(--st-muted)]">It&apos;s in your order email and on your receipt.</p>
              {error ? <p className="mt-3 text-sm text-[#C0392B]">{error}</p> : null}
            </form>

            {found ? <OrderCard o={found} highlight /> : null}

            <div className="mt-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--st-muted)]">Your orders from this shop</p>
              {state === "loading" ? <p className="mt-4 text-sm text-[var(--st-muted)]">Loading…</p> : null}
              {state === "error" ? <p className="mt-4 text-sm text-[#C0392B]">We couldn&apos;t load your orders. Please refresh.</p> : null}
              {state === "ready" && orders && !orders.length ? <p className="mt-4 text-sm text-[var(--st-muted)]">No orders yet.</p> : null}
              <div className="mt-4 space-y-4">
                {(orders ?? []).filter((o) => o.id !== found?.id).map((o) => (
                  <OrderCard key={o.id} o={o} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function OrderCard({ o, highlight = false }: { o: Order; highlight?: boolean }) {
  const { look, rezlify } = useStore();
  const badge = statusFor(o);
  const at = stepIndex(o);
  const closed = o.status === "cancelled" || o.status === "refunded";
  const title = o.items?.length ? `${o.items[0].title}${o.items.length > 1 ? ` and ${o.items.length - 1} more` : ""}` : o.listing.title;
  const photo = o.items?.[0]?.photoUrl ?? o.listing.photoUrl;

  return (
    <div className={cn("mt-4 p-5", look === "mega" ? "rounded-xl bg-[var(--st-surface)]" : "border border-[var(--st-line)]", highlight && "ring-2 ring-[var(--st-ink)]")}>
      <div className="flex gap-4">
        <Img src={photo} className={cn("h-20 w-16 shrink-0 object-cover", look === "mega" && "rounded-md")} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[13px] text-[var(--st-muted)]">{o.reference}</p>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", badge.tone === "success" ? "bg-emerald-50 text-emerald-700" : badge.tone === "danger" ? "bg-red-50 text-red-700" : badge.tone === "amber" ? "bg-amber-50 text-amber-800" : "bg-[var(--st-soft)] text-[var(--st-ink)]")}>{badge.label}</span>
          </div>
          <p className="mt-1 line-clamp-2 text-[15px] font-medium text-[var(--st-ink)]">{title}</p>
          <p className="mt-0.5 text-[14px] font-semibold text-[var(--st-ink)]">
            {naira(o.itemAmount)} <span className="font-normal text-[var(--st-muted)]">· {new Date(o.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span>
          </p>
        </div>
      </div>

      {!closed && at >= 0 ? (
        <ol className="mt-5 grid grid-cols-3 gap-2">
          {steps.map((s, i) => (
            <li key={s.key}>
              <span className={cn("block h-1.5 rounded-full", i <= at ? "bg-[var(--st-accent)]" : "bg-[var(--st-line)]")} />
              <span className={cn("mt-2 block text-[12px]", i <= at ? "font-semibold text-[var(--st-ink)]" : "text-[var(--st-muted)]")}>{s.label}</span>
            </li>
          ))}
        </ol>
      ) : null}

      <a href={`${rezlify}/orders/${o.id}`} className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--st-ink)] underline underline-offset-4">
        {o.status === "pending_payment" ? "Pay or see details" : o.actions?.confirm ? "Confirm you received it" : "See details"}
        <Icon name="arrow" className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
