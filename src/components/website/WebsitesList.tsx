"use client";

import Link from "next/link";
import { studioHref } from "@/lib/studio-host";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { BuilderLoading } from "./builder/BuilderLoading";
import { HostedCard } from "@/components/hosting/HostedCard";
import { listHosted, type HostedSite } from "@/lib/hosted";
import { useSessionStatus } from "@/lib/session";
import { useActingAs } from "@/lib/team";
import { deleteMySite, fetchMySites, type MySiteList, type MySiteSummary } from "@/lib/site-builder";
import { getCurrentSite, setCurrentSite } from "@/lib/site-current";
import { fetchPublishing, stateLabel, type Publishing } from "@/lib/site-publishing";

const small = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/40 disabled:opacity-50";
const primary = "inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";

function status(site: MySiteSummary) {
  if (!site.publishedAt) return { label: "Draft", style: "bg-amber-100 text-amber-900" };
  if (site.hasUnpublishedChanges) return { label: "Unpublished changes", style: "bg-amber-100 text-amber-900" };
  return { label: "Live", style: "bg-green-100 text-green-900" };
}

function Mark({ site }: { site: MySiteSummary }) {
  if (site.logoPath) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.logoPath} alt="" className="size-14 shrink-0 rounded-[16px] border border-line bg-card object-contain shadow-card" />;
  }
  return (
    <span className="flex size-14 shrink-0 items-center justify-center rounded-[16px] border border-line bg-card text-xl font-extrabold text-brand-500 shadow-card" aria-hidden="true">
      {site.title.trim().charAt(0).toUpperCase() || "W"}
    </span>
  );
}

/** Every website this person has, built with Rezlify or brought as code: open one, make another, or delete one. */
export function WebsitesList() {
  const team = useActingAs();
  const session = useSessionStatus();
  const [list, setList] = useState<MySiteList | null>(null);
  const [hosted, setHosted] = useState<HostedSite[] | null>(null);
  const [hostedError, setHostedError] = useState("");
  const [pub, setPub] = useState<Publishing | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [askingId, setAskingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    // Own-code websites load on their own, so a problem there never hides the built ones.
    listHosted()
      .then((h) => {
        setHosted(h.sites);
        setHostedError("");
      })
      .catch((e: Error) => {
        setHosted([]);
        setHostedError(e.message);
      });
    try {
      setList(await fetchMySites());
      // Payment details are extra: the list still works if they can't load.
      fetchPublishing().then(setPub).catch(() => setPub(null));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load your websites.");
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session !== "authenticated") return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [session, load]);

  async function remove(site: MySiteSummary) {
    setBusyId(site.id);
    setNotice("");
    try {
      await deleteMySite(site.id);
      if (getCurrentSite() === site.id) setCurrentSite(null);
      setAskingId(null);
      setNotice(`"${site.title}" was deleted.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "We couldn't delete it. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <p className="text-center text-sm text-muted">{error}</p>;
  if (!list || (!team && !hosted)) return <BuilderLoading label="Loading your websites…" />;

  const full = !list.canCreate;
  const own = team ? [] : (hosted ?? []);
  const none = list.sites.length === 0 && own.length === 0;
  const payStates = !pub || pub.free ? new Map<string, ReturnType<typeof stateLabel> & { state: string }>() : new Map(pub.sites.map((p) => [p.id, { ...stateLabel(p), state: p.state }]));
  const needRenewal = [...payStates.values()].filter((v) => v.state === "ending" || v.state === "grace" || v.state === "paused" || v.state === "unpaid").length;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/studio" className="text-sm font-semibold text-muted hover:text-ink">← Studio</Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[40px]">Your websites</h1>
          <p className="m-0 mt-1 text-sm text-muted">
            {team ? `${list.sites.length} of ${list.limit} websites. Each has its own address, design and pages.` : "Every website you have made."}
          </p>
        </div>
        {!team ? (
          <Link href={studioHref("/account/websites/new")} className={primary}>New website</Link>
        ) : full ? (
          <button type="button" disabled className={primary}>New website</button>
        ) : (
          <Link href={studioHref("/account/website?new=1")} onClick={() => setCurrentSite(null)} className={primary}>New website</Link>
        )}
      </div>
      {team && full ? <p className="mt-2 text-[13px] text-muted">You have the most websites you can have. Delete one to make another.</p> : null}

      {needRenewal > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
          <p className="m-0 text-sm font-semibold">
            {needRenewal === 1 ? "1 website needs renewing." : `${needRenewal} websites need renewing.`} Paused websites can&rsquo;t be seen by visitors until they are renewed.
          </p>
          <Link href={studioHref("/account/website/publish")} className={primary}>Renew now</Link>
        </div>
      ) : null}

      {!team && hostedError ? <p role="alert" className="mt-4 text-sm text-muted">{hostedError}</p> : null}

      {notice ? (
        <p role="status" className="mt-4 rounded-[12px] bg-sand px-4 py-3 text-sm font-semibold">{notice}</p>
      ) : null}

      {none ? (!team && hostedError ? null : (
        <div className="mt-6 rounded-[18px] border border-dashed border-line-strong bg-card p-8 text-center">
          <p className="m-0 text-lg font-extrabold">No website yet</p>
          <p className="m-0 mt-1 text-sm text-muted">{team ? "Pick a design and answer a few questions. It takes a few minutes." : "Build one with Rezlify, or bring your own code."}</p>
          <Link href={studioHref(team ? "/account/website?new=1" : "/account/websites/new")} className={cn(primary, "mt-4")}>Make your first website</Link>
        </div>
      )) : (
        <ul className="m-0 mt-6 grid list-none gap-4 p-0 md:grid-cols-2 lg:grid-cols-3">
          {list.sites.map((site) => {
            const st = status(site);
            const asking = askingId === site.id;
            return (
              <li key={site.id} className="overflow-hidden rounded-[16px] border border-line bg-card transition-colors hover:border-brand-500/50">
                <div className="p-5">
                <div className="flex items-start gap-3">
                  <Mark site={site} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 truncate text-[17px] font-extrabold">{site.title}</h2>
                      {payStates.get(site.id)?.state !== "paused" && <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", st.style)}>{st.label}</span>}
                      {payStates.get(site.id) && ["ending", "grace", "paused", "unpaid"].includes(payStates.get(site.id)!.state) ? (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[12px] font-semibold text-red-900">{payStates.get(site.id)!.label}</span>
                      ) : null}
                      {site.newEnquiries > 0 ? <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[12px] font-semibold text-blue-900">{site.newEnquiries} new {site.newEnquiries === 1 ? "enquiry" : "enquiries"}</span> : null}
                    </div>
                    <p className="m-0 truncate text-[13px] text-muted">{site.name ? `${site.name}.rezlify.com` : "No address yet"}</p>
                    <p className="m-0 mt-1 text-[12px] text-muted">
                      {site.productCount} {site.productCount === 1 ? "product" : "products"} · {site.orderCount} {site.orderCount === 1 ? "order" : "orders"}
                    </p>
                  </div>
                </div>

                {asking ? (
                  <div className="mt-4 rounded-[12px] bg-sand p-4">
                    {site.orderCount > 0 ? (
                      <p className="m-0 text-sm">
                        <strong>{site.title}</strong> has orders, so it can&rsquo;t be deleted. You need them for your earnings records. You can unpublish it or leave it as it is.
                      </p>
                    ) : (
                      <p className="m-0 text-sm">
                        Delete <strong>{site.title}</strong>? Its pages, photos and enquiries go with it (your products stay in Products), and {site.name ? `${site.name}.rezlify.com` : "its address"} becomes free. This can&rsquo;t be undone.
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {site.orderCount === 0 ? (
                        <button type="button" disabled={busyId === site.id} onClick={() => void remove(site)} className="inline-flex h-10 items-center justify-center rounded-[10px] bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                          {busyId === site.id ? "Deleting…" : "Yes, delete it"}
                        </button>
                      ) : null}
                      <button type="button" onClick={() => setAskingId(null)} className={small}>{site.orderCount > 0 ? "Close" : "Keep it"}</button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/account/website?site=${site.id}`} onClick={() => setCurrentSite(site.id)} className={primary}>Open</Link>
                    {site.publishedAt && site.name ? (
                      <a href={`https://${site.name}.rezlify.com`} target="_blank" rel="noopener noreferrer" className={small}>View live</a>
                    ) : null}
                    {!team && <button type="button" onClick={() => setAskingId(site.id)} className={cn(small, "ml-auto text-red-700")}>Delete</button>}
                  </div>
                )}
                </div>
              </li>
            );
          })}
          {own.map((site) => (
            <HostedCard
              key={site.id}
              site={site}
              onDeleted={(message) => {
                setNotice(message);
                void load();
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
