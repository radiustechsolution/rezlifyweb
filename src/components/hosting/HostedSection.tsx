"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listHosted, type HostedList, type HostedSite } from "@/lib/hosted";
import { studioHref } from "@/lib/studio-host";
import { cn } from "@/lib/utils";
import { button, card, primaryButton } from "./styles";

export const STATUS: Record<HostedSite["status"], { label: string; style: string }> = {
  live: { label: "Live", style: "bg-green-100 text-green-900" },
  taken_down: { label: "Taken down", style: "bg-sand text-muted" },
  removed: { label: "Removed by Rezlify", style: "bg-red-100 text-red-900" },
};

/** On the Websites page: the two ways to make a website, and the sites made from the owner's own code. */
export function HostedSection({ buildHref, canBuild, onBuild }: { buildHref: string; canBuild: boolean; onBuild: () => void }) {
  const [list, setList] = useState<HostedList | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listHosted().then(setList).catch((e: Error) => setError(e.message));
  }, []);

  const full = list ? list.sites.length >= list.limit : false;

  return (
    <div className="mt-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className={cn(card, "flex flex-col items-start gap-2 p-6")}>
          <h2 className="m-0 text-xl font-extrabold">Build with Rezlify</h2>
          <p className="m-0 text-sm text-muted">Choose a design and answer a few questions. No code needed.</p>
          {canBuild ? (
            <Link href={buildHref} onClick={onBuild} className={cn(button, "mt-2")}>Start building</Link>
          ) : (
            <p className="m-0 mt-2 text-[13px] text-muted">You have the most built websites you can have.</p>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 rounded-[16px] border-2 border-brand-500 bg-card p-6">
          <h2 className="m-0 text-xl font-extrabold">Bring your own code</h2>
          <p className="m-0 text-sm text-muted">Built it with Claude, ChatGPT or yourself? Paste or upload it and get a live link.</p>
          {full ? (
            <p className="m-0 mt-2 text-[13px] text-muted">You have {list?.limit} websites of your own code, which is the most for now.</p>
          ) : (
            <Link href={studioHref("/account/websites/code")} className={cn(primaryButton, "mt-2")}>Paste or upload</Link>
          )}
        </div>
      </div>

      {error ? <p role="alert" className="mt-4 text-sm text-muted">{error}</p> : null}

      {list && list.sites.length > 0 ? (
        <div className={cn(card, "mt-6 overflow-hidden")}>
          <h2 className="m-0 border-b border-line px-5 py-4 text-base font-extrabold">Your own code</h2>
          <ul className="m-0 list-none p-0">
            {list.sites.map((site) => (
              <li key={site.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-4 last:border-b-0">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="m-0 truncate font-bold">{site.name}</p>
                  <p className="m-0 truncate text-[13px] text-muted">{site.url.replace("https://", "")}</p>
                </div>
                <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", STATUS[site.status].style)}>{STATUS[site.status].label}</span>
                <Link href={studioHref(`/account/websites/code/site?id=${site.id}`)} className={button}>Manage</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
