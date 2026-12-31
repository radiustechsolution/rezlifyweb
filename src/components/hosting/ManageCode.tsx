"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BuilderLoading } from "@/components/website/builder/BuilderLoading";
import { deleteHosted, getHosted, restoreHosted, takeDownHosted, type HostedSite, type HostedVersion } from "@/lib/hosted";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { cn } from "@/lib/utils";
import { STATUS } from "./HostedCard";
import { button, card, primaryButton } from "./styles";

const when = (v: HostedVersion) =>
  `${new Date(v.created_at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}, ${v.source === "paste" ? "pasted code" : "uploaded files"}`;

/** One hosted website: its link, versions, taking it down and deleting it. */
export function ManageCode() {
  const params = useSearchParams();
  const id = params.get("id");
  const session = useSessionStatus();
  const [site, setSite] = useState<HostedSite | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(params.get("published") ? "Published. Your website is live." : "");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
    if (session === "authenticated" && id) getHosted(id).then(setSite).catch((e: Error) => setError(e.message));
  }, [id, session]);

  if (!id || (error && !site)) return <p className="p-10 text-center text-sm text-muted">{error || "Website not found."}</p>;
  if (!site) return <BuilderLoading label="Loading…" />;

  async function change(work: () => Promise<HostedSite>, done: string) {
    setBusy(true);
    setError("");
    try {
      setSite(await work());
      setNotice(done);
      setAsking(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function destroy(siteId: string) {
    setBusy(true);
    setError("");
    try {
      await deleteHosted(siteId);
      router.push(studioHref("/account/websites"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const removed = site.status === "removed";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Link href={studioHref("/account/websites")} className="text-sm font-semibold text-muted hover:text-ink">← Your websites</Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="m-0 truncate text-[28px] font-extrabold tracking-[-0.03em] sm:text-[34px]">{site.name}</h1>
          <p className="m-0 mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className="break-all">{site.url.replace("https://", "")}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", STATUS[site.status].style)}>{STATUS[site.status].label}</span>
          </p>
        </div>
        <button type="button" onClick={() => void navigator.clipboard.writeText(site.url).then(() => setNotice("Link copied."))} className={button}>Copy link</button>
        {site.status === "live" ? <a href={site.url} target="_blank" rel="noopener noreferrer" className={button}>Visit site</a> : null}
        {removed ? null : <Link href={studioHref(`/account/websites/code?id=${site.id}`)} className={primaryButton}>Update</Link>}
      </div>

      {notice ? <p role="status" className="mt-4 rounded-[12px] bg-brand-500/10 px-4 py-3 text-sm font-bold">{notice}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-[12px] bg-red-50 px-4 py-3 text-sm font-bold text-red-900">{error}</p> : null}
      {removed ? (
        <p className="mt-4 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          Rezlify took this website offline: {site.removed_reason}. Contact support if you think this is a mistake.
        </p>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={cn(card, "overflow-hidden")}>
          <h2 className="m-0 border-b border-line px-5 py-4 text-base font-extrabold">Versions</h2>
          <ul className="m-0 list-none p-0">
            {site.versions?.map((v) => (
              <li key={v.number} className="flex items-center gap-3 border-b border-line px-5 py-4 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <p className="m-0 font-bold">Version {v.number}</p>
                  <p className="m-0 text-[13px] text-muted">{when(v)}</p>
                </div>
                {v.number === site.live_version && site.status === "live" ? (
                  <span className="text-sm font-bold text-brand-500">Live now</span>
                ) : removed ? null : (
                  <button type="button" disabled={busy} onClick={() => void change(() => restoreHosted(site.id, v.number), `Version ${v.number} is live.`)} className={button}>Restore</button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {removed ? null : (
          <div className="flex flex-col gap-6">
            {site.status === "live" ? (
              <div className={cn(card, "flex flex-col items-start gap-2 p-5")}>
                <h2 className="m-0 text-base font-extrabold">Take this site down</h2>
                <p className="m-0 text-sm text-muted">Visitors stop seeing it. Your versions are kept, and you can restore one any time.</p>
                {asking ? (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} onClick={() => void change(() => takeDownHosted(site.id), "Your website is offline.")} className={cn(button, "border-red-300 text-red-700")}>Yes, take it down</button>
                    <button type="button" onClick={() => setAsking(false)} className={button}>Keep it live</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setAsking(true)} className={cn(button, "text-red-700")}>Take down</button>
                )}
              </div>
            ) : null}
            <div className={cn(card, "flex flex-col items-start gap-2 p-5")}>
              <h2 className="m-0 text-base font-extrabold">Delete permanently</h2>
              <p className="m-0 text-sm text-muted">Erases every file and version, and frees the address for anyone to use. This can&rsquo;t be undone.</p>
              {deleting ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={() => void destroy(site.id)} className={cn(button, "border-red-600 bg-red-600 text-white hover:border-red-700")}>Yes, delete it</button>
                  <button type="button" disabled={busy} onClick={() => setDeleting(false)} className={button}>Keep it</button>
                </div>
              ) : (
                <button type="button" onClick={() => setDeleting(true)} className={cn(button, "text-red-700")}>Delete website</button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
