"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteHosted, type HostedSite } from "@/lib/hosted";
import { studioHref } from "@/lib/studio-host";
import { cn } from "@/lib/utils";

export const STATUS: Record<HostedSite["status"], { label: string; style: string }> = {
  live: { label: "Live", style: "bg-green-100 text-green-900" },
  taken_down: { label: "Taken down", style: "bg-sand text-muted" },
  removed: { label: "Removed by Rezlify", style: "bg-red-100 text-red-900" },
};

const small = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/40 disabled:opacity-50";

/** A website made from the owner's own code, as a card on the Websites page. */
export function HostedCard({ site, onDeleted }: { site: HostedSite; onDeleted: (message: string) => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const address = site.url.replace("https://", "");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await deleteHosted(site.id);
      onDeleted(`"${site.name}" was deleted.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't delete it. Please try again.");
      setBusy(false);
    }
  }

  return (
    <li className="overflow-hidden rounded-[16px] border border-line bg-card transition-colors hover:border-brand-500/50">
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-[16px] border border-line bg-card text-xl font-extrabold text-brand-500 shadow-card" aria-hidden="true">
            {site.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 truncate text-[17px] font-extrabold">{site.name}</h2>
              <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", STATUS[site.status].style)}>{STATUS[site.status].label}</span>
            </div>
            <p className="m-0 truncate text-[13px] text-muted">{address}</p>
            <p className="m-0 mt-1 text-[12px] text-muted">Your own code</p>
          </div>
        </div>

        {asking ? (
          <div className="mt-4 rounded-[12px] bg-sand p-4">
            <p className="m-0 text-sm">
              Delete <strong>{site.name}</strong>? All its files and versions are erased, and {address} becomes free for anyone to use. This can&rsquo;t be undone.
            </p>
            {error ? <p role="alert" className="m-0 mt-2 text-sm font-semibold text-red-700">{error}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void remove()} className="inline-flex h-10 items-center justify-center rounded-[10px] bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                {busy ? "Deleting…" : "Yes, delete it"}
              </button>
              <button type="button" disabled={busy} onClick={() => setAsking(false)} className={small}>Keep it</button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={studioHref(`/account/websites/code/site?id=${site.id}`)} className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:opacity-90">Manage</Link>
            {site.status === "live" ? (
              <a href={site.url} target="_blank" rel="noopener noreferrer" className={small}>View live</a>
            ) : null}
            {site.status === "removed" ? null : <button type="button" onClick={() => setAsking(true)} className={cn(small, "ml-auto text-red-700")}>Delete</button>}
          </div>
        )}
      </div>
    </li>
  );
}
