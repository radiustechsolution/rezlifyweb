"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { BuilderLoading } from "@/components/website/builder/BuilderLoading";
import {
  checkAddress, createHosted, getHosted, HOSTED_MAX_BYTES, HostedError, packFolder, sendFile, updateHosted, type HostedSite,
} from "@/lib/hosted";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { cn } from "@/lib/utils";
import { HostingIcon } from "./icons";
import { card, primaryButton, button } from "./styles";

const AI_MESSAGE = "Give me this as a static website I can upload, with index.html. If it needs a build, tell me the steps.";

type Picked = { blob: Blob; name: string; label: string };

/** Paste or upload a website: a new one, or an update to one (?id=). */
export function PublishCode() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const session = useSessionStatus();
  const [site, setSite] = useState<HostedSite | null>(null);
  const [tab, setTab] = useState<"paste" | "upload">("paste");
  const [code, setCode] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState<{ name: string; free: boolean; message: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; code: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/studio")}`);
  }, [session]);

  useEffect(() => {
    if (id && session === "authenticated") getHosted(id).then(setSite).catch((e: Error) => setError({ message: e.message, code: "" }));
  }, [id, session]);

  useEffect(() => {
    if (id || name.length < 3) return;
    const timer = window.setTimeout(() => {
      checkAddress(name).then((r) => setAddress({ name, ...r })).catch(() => setAddress(null));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [id, name]);

  if (session !== "authenticated" || (id && !site && !error)) return <BuilderLoading label="Loading…" />;

  const fail = (e: unknown) => setError({ message: e instanceof Error ? e.message : "Something went wrong.", code: e instanceof HostedError ? e.code : "" });

  function pickFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPicked(null);
    if (!/\.(zip|html?)$/i.test(file.name)) return setError({ message: "Choose an .html or .zip file, or use Choose folder.", code: "" });
    if (file.size > HOSTED_MAX_BYTES) return setError({ message: "Your website is bigger than 30 MB.", code: "" });
    setPicked({ blob: file, name: file.name, label: file.name });
  }

  async function pickFolder(files: FileList | null) {
    if (!files?.length) return;
    // Copy now: the input is cleared right after, which empties its list.
    const chosen = Array.from(files);
    const folder = chosen[0].webkitRelativePath.split("/")[0];
    setError(null);
    setPicked(null);
    try {
      const { blob, count } = await packFolder(chosen);
      setPicked({ blob, name: "folder.zip", label: `${folder} folder, ${count} ${count === 1 ? "file" : "files"}` });
    } catch (e) {
      fail(e);
    }
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    pickFile(e.dataTransfer.files[0]);
  }

  async function publish() {
    setBusy(true);
    setError(null);
    try {
      let content;
      if (tab === "paste") content = { code };
      else {
        setProgress(0);
        content = { upload: await sendFile(picked!.blob, picked!.name, setProgress) };
      }
      const saved = id ? await updateHosted(id, content) : await createHosted(name, content);
      router.push(studioHref(`/account/websites/code/site?id=${saved.id}&published=1`));
    } catch (e) {
      fail(e);
      setBusy(false);
      setProgress(null);
    }
  }

  const ready = (tab === "paste" ? code.trim() !== "" : picked !== null) && (id ? Boolean(site) : name.length >= 3 && address?.free !== false);
  const tabClass = (on: boolean) => cn(button, on && "border-brand-500 bg-brand-500/10 hover:border-brand-500");
  const soon = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-dashed border-line-strong px-4 text-sm font-semibold text-muted";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Link href={studioHref("/account/websites")} className="text-sm font-semibold text-muted hover:text-ink">← Your websites</Link>
      <h1 className="m-0 mt-4 text-[28px] font-extrabold tracking-[-0.03em] sm:text-[34px]">{site ? `Update ${site.name}` : "Bring your own code"}</h1>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={tab === "paste"} onClick={() => { setTab("paste"); setError(null); }} className={tabClass(tab === "paste")}><HostingIcon name="code" />Paste code</button>
            <button type="button" aria-pressed={tab === "upload"} onClick={() => { setTab("upload"); setError(null); }} className={tabClass(tab === "upload")}><HostingIcon name="upload" />Upload files</button>
            <span className={soon}><HostingIcon name="github" />GitHub, soon</span>
            <span className={soon}><HostingIcon name="connect" />Connect AI, soon</span>
          </div>

          {tab === "paste" ? (
            <textarea
              aria-label="Your website code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              placeholder={"Paste your whole page here. It usually starts with <!DOCTYPE html>"}
              className="mt-4 h-[340px] w-full resize-y rounded-[14px] border border-line-strong bg-card p-4 font-mono text-[13px] leading-relaxed sm:h-[420px]"
            />
          ) : (
            <div onDragOver={(e) => e.preventDefault()} onDrop={drop} className="mt-4 flex h-[340px] flex-col items-center justify-center gap-3 rounded-[14px] border-2 border-dashed border-line-strong p-6 text-center sm:h-[420px]">
              <p className="m-0 text-lg font-extrabold">{picked ? picked.label : "Drop a .zip or .html file here"}</p>
              <p className="m-0 text-sm text-muted">It needs an index.html. Up to 30 MB.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} className={button}>Choose file</button>
                <button type="button" onClick={() => folderInput.current?.click()} className={button}>Choose folder</button>
              </div>
              <input ref={fileInput} type="file" accept=".zip,.html,.htm" hidden onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
              <input ref={(el) => { folderInput.current = el; el?.setAttribute("webkitdirectory", ""); }} type="file" multiple hidden onChange={(e) => { void pickFolder(e.target.files); e.target.value = ""; }} />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {site ? (
            <p className="m-0 text-sm text-muted">Your new version replaces what visitors see at <strong className="text-ink">{site.url.replace("https://", "")}</strong>. You can restore an older one.</p>
          ) : (
            <>
              <label htmlFor="address" className="font-bold">Your address</label>
              <input
                id="address"
                value={name}
                maxLength={30}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="yourname"
                className="h-11 rounded-[10px] border border-line-strong bg-card px-3"
              />
              <p className="m-0 break-all text-sm text-muted">{name || "yourname"}.sites.rezlify.com</p>
              {address && address.name === name && name.length >= 3 ? (
                <p role="status" className={cn("m-0 text-sm font-bold", address.free ? "text-brand-500" : "text-red-700")}>{address.message}</p>
              ) : null}
            </>
          )}

          {error ? (
            <div role="alert" className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-900">
              {error.message}
              {error.code === "email_unverified" ? <Link href={studioHref("/studio/verify-email")} className="mt-2 block underline">Confirm your email</Link> : null}
            </div>
          ) : null}

          <button type="button" disabled={!ready || busy} onClick={() => void publish()} className={cn(primaryButton, "min-h-12")}>
            {busy ? (progress !== null && progress < 1 ? `Sending… ${Math.round(progress * 100)}%` : "Publishing…") : site ? "Publish update" : "Publish"}
          </button>

          <div className={cn(card, "flex flex-col gap-2 p-4 text-sm leading-relaxed")}>
            <h2 className="m-0 text-[15px] font-extrabold">What can I upload?</h2>
            <p className="m-0"><strong>One page:</strong> paste it or upload the .html file.</p>
            <p className="m-0"><strong>A website folder or zip:</strong> it must have index.html. Up to 30 MB.</p>
            <p className="m-0"><strong>React, Vite or Lovable:</strong> build it first, then upload the <strong>dist</strong> folder.</p>
            <p className="m-0 text-muted"><strong>Not yet:</strong> PHP, WordPress, or code that needs its own server or database.</p>
            <p className="m-0 border-t border-line pt-3 font-bold">Not sure? Ask the AI that built it</p>
            <p className="m-0 rounded-[10px] bg-sand p-3">&ldquo;{AI_MESSAGE}&rdquo;</p>
            <button type="button" onClick={() => void navigator.clipboard.writeText(AI_MESSAGE).then(() => setCopied(true))} className={button}>{copied ? "Copied" : "Copy this message"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
