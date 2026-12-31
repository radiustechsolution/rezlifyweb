"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { button, card, primaryButton } from "@/components/hosting/styles";
import { listHosted, type HostedList } from "@/lib/hosted";
import { useSessionStatus } from "@/lib/session";
import { fetchMySites, type MySiteList } from "@/lib/site-builder";
import { setCurrentSite } from "@/lib/site-current";
import { studioHref } from "@/lib/studio-host";
import { useActingAs } from "@/lib/team";
import { cn } from "@/lib/utils";
import { BuilderLoading } from "./builder/BuilderLoading";

/** The two ways to make a website. A team member can only build for the owner. */
export function NewWebsite() {
  const team = useActingAs();
  const session = useSessionStatus();
  const [built, setBuilt] = useState<MySiteList | null>(null);
  const [hosted, setHosted] = useState<HostedList | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session !== "authenticated") return;
    fetchMySites().then(setBuilt).catch((e: Error) => setError(e.message));
    listHosted().then(setHosted).catch((e: Error) => setError(e.message));
  }, [session]);

  if (error) return <p className="text-center text-sm text-muted">{error}</p>;
  if (!built || (!team && !hosted)) return <BuilderLoading label="Loading…" />;

  const hostedFull = hosted ? hosted.sites.length >= hosted.limit : false;

  return (
    <>
      <Link href={studioHref("/account/websites")} className="text-sm font-semibold text-muted hover:text-ink">← Your websites</Link>
      <h1 className="m-0 mt-4 text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[40px]">New website</h1>
      <p className="m-0 mt-1 text-sm text-muted">How do you want to make it?</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className={cn(card, "flex flex-col items-start gap-2 p-6")}>
          <h2 className="m-0 text-xl font-extrabold">Build with Rezlify</h2>
          <p className="m-0 text-sm text-muted">Choose a design and answer a few questions. No code needed.</p>
          {built.canCreate ? (
            <Link href={studioHref("/account/website?new=1")} onClick={() => setCurrentSite(null)} className={cn(primaryButton, "mt-2")}>Start building</Link>
          ) : (
            <p className="m-0 mt-2 text-[13px] text-muted">You have the most built websites you can have. Delete one to make another.</p>
          )}
        </div>
        {team ? null : (
          <div className={cn(card, "flex flex-col items-start gap-2 p-6")}>
            <h2 className="m-0 text-xl font-extrabold">Bring your own code</h2>
            <p className="m-0 text-sm text-muted">Built it with Claude, ChatGPT or yourself? Paste or upload it and get a live link.</p>
            {hostedFull ? (
              <p className="m-0 mt-2 text-[13px] text-muted">You have {hosted?.limit} websites of your own code, which is the most for now.</p>
            ) : (
              <Link href={studioHref("/account/websites/code")} className={cn(button, "mt-2")}>Paste or upload</Link>
            )}
          </div>
        )}
      </div>
    </>
  );
}
