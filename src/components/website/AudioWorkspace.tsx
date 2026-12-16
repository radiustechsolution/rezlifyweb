"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import { MAIN_ORIGIN } from "@/lib/meet-host";
import { fetchMySite, type MySite } from "@/lib/site-builder";
import { AUDIO_ACCEPT, audioDownload, deleteAudio, shareAudio, fetchAudios, formatBytes, formatLength, renameAudio, uploadAudio, waitForAudio, type AudioLibrary, type SiteAudio } from "@/lib/site-audio";
import { BuilderLoading } from "./builder/BuilderLoading";
import { Ico } from "./builder/icons";

const THEME_KEY = "rz_builder_theme";
type Theme = "light" | "dark";

function startTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

const MANAGE = [
  ["Studio home", "/studio"],
  ["Website", "/account/website"],
  ["Orders", "/account/website/orders"],
  ["Enquiries", "/account/website/enquiries"],
  ["Earnings", "/account/website/earnings"],
  ["Products", "/account/website/products"],
  ["Galleries", "/account/website/galleries"],
] as const;

const gradientButton = "inline-flex h-10 items-center justify-center gap-2 rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50";
const iconButton = "flex size-10 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand";
const smallButton = "inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

type Sending = { key: number; name: string; fraction: number; error?: string };

/** The owner's recordings: upload (any phone or recorder format), listen, rename, download and delete. */
export function AudioWorkspace() {
  const session = useSessionStatus();
  const [site, setSite] = useState<MySite | null | undefined>(undefined);
  const [lib, setLib] = useState<AudioLibrary | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [theme, setTheme] = useState<Theme>(startTheme);
  const [sending, setSending] = useState<Sending[]>([]);
  const [renaming, setRenaming] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const counter = useRef(0);

  const say = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice((now) => (now === message ? "" : now)), 5000);
  }, []);

  const patch = useCallback((audio: SiteAudio) => setLib((l) => (l ? { ...l, list: l.list.map((a) => (a.id === audio.id ? audio : a)) } : l)), []);

  const reload = useCallback(() => fetchAudios().then(setLib).catch(() => undefined), []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/account/website/audio")}`);
    if (session !== "authenticated") return;
    let live = true;
    Promise.all([fetchMySite(), fetchAudios()])
      .then(([mine, l]) => {
        if (!live) return;
        setSite(mine);
        setLib(l);
        // A recording that was still converting when the person left: keep watching it.
        l.list.filter((a) => a.status === "processing").forEach((a) => void waitForAudio(a).then((done) => {
          if (!live) return;
          patch(done);
          void reload();
        }));
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your audio."));
    return () => {
      live = false;
    };
  }, [session, patch, reload]);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // The choice just won't be remembered.
    }
  }

  async function addFiles(files: File[]) {
    if (!lib) return;
    for (const file of files) {
      const key = ++counter.current;
      setSending((s) => [...s, { key, name: file.name, fraction: 0 }]);
      try {
        const made = await uploadAudio(file, { onProgress: (fraction) => setSending((s) => s.map((x) => (x.key === key ? { ...x, fraction } : x))) });
        setLib((l) => (l ? { ...l, list: [made, ...l.list] } : l));
        setSending((s) => s.filter((x) => x.key !== key));
        void reload();
        if (made.status === "processing") {
          say(`${made.title} is being made into an MP3 so it plays everywhere. It will be ready in a moment.`);
          void waitForAudio(made).then((done) => {
            patch(done);
            void reload();
            if (done.status === "failed") say(done.error || `${done.title} could not be converted.`);
          });
        } else {
          say(`${made.title} is ready.`);
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : "That did not upload.";
        setSending((s) => s.map((x) => (x.key === key ? { ...x, error: message } : x)));
      }
    }
  }

  async function saveName(a: SiteAudio) {
    const title = draft.trim();
    setRenaming(null);
    if (!title || title === a.title) return;
    try {
      patch(await renameAudio(a.id, title));
    } catch (e) {
      say(e instanceof Error ? e.message : "That did not save.");
    }
  }

  async function share(a: SiteAudio) {
    try {
      const token = a.shareToken ?? (await shareAudio(a.id, true));
      if (!token) return say("We couldn't make a link for that recording.");
      patch({ ...a, shareToken: token });
      const link = `${MAIN_ORIGIN}/listen/${token}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: a.title, url: link });
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return;
        }
      }
      await navigator.clipboard.writeText(link);
      say("Link copied. Anyone with it can listen to this recording and download it.");
    } catch (e) {
      say(e instanceof Error ? e.message : "We couldn't share that recording.");
    }
  }

  async function stopSharing(a: SiteAudio) {
    if (!window.confirm(`Stop sharing "${a.title}"? Its link will stop working.`)) return;
    try {
      await shareAudio(a.id, false);
      patch({ ...a, shareToken: null });
      say("Sharing is off. The link no longer works.");
    } catch (e) {
      say(e instanceof Error ? e.message : "We couldn't turn sharing off.");
    }
  }

  async function remove(a: SiteAudio) {
    if (!window.confirm(`Delete "${a.title}"? If it is on your website, the player there stops working. This cannot be undone.`)) return;
    try {
      await deleteAudio(a.id);
      setLib((l) => (l ? { ...l, list: l.list.filter((x) => x.id !== a.id) } : l));
      void reload();
    } catch (e) {
      say(e instanceof Error ? e.message : "We couldn't delete that.");
    }
  }

  if (error) return <p className="p-6 text-center text-sm text-muted">{error}</p>;
  if (session === "guest") return null;
  if (site === undefined || lib === null) return <BuilderLoading label="Opening your audio…" />;

  const percentUsed = Math.min(100, Math.round((lib.usedBytes / Math.max(1, lib.quotaBytes)) * 100));
  const busy = sending.some((s) => !s.error);

  return (
    <div
      className={cn("flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 text-ink sm:gap-3 sm:p-3", theme === "dark" && "builder-dark")}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="grid shrink-0 grid-cols-[1fr_auto] items-center gap-3 rounded-[18px] border border-line bg-card px-3 py-2.5 shadow-card">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/studio" aria-label="Back to Studio" title="Back to Studio" className={cn(iconButton, "shrink-0")}>
            <Ico name="back" />
          </Link>
          <div className="min-w-0">
            <h1 className="m-0 truncate text-[16px] font-extrabold tracking-[-0.01em]">Audio library</h1>
            <p className="m-0 truncate text-[12px] text-muted">{site?.name ? `${site.name}.rezlify.com` : (site?.title ?? "Your recordings")}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch the builder to light mode" : "Switch the builder to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className={iconButton}>
            <Ico name={theme === "dark" ? "sun" : "moon"} />
          </button>
          <details className="relative">
            <summary aria-label="Manage" title="Manage" className={cn(iconButton, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
              <Ico name="manage" />
            </summary>
            <ul className="absolute right-0 z-30 m-0 mt-1.5 w-52 list-none rounded-[14px] border border-line bg-card p-1.5 shadow-lift">
              {MANAGE.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className={cn("flex items-center rounded-[8px] px-3 py-2 text-sm font-semibold hover:bg-sand")}>{label}</Link>
                </li>
              ))}
            </ul>
          </details>
          <button type="button" onClick={() => picker.current?.click()} className={gradientButton}>
            <Ico name="upload" />
            <span className="hidden sm:inline">Upload audio</span>
          </button>
          <input ref={picker} type="file" accept={AUDIO_ACCEPT} multiple hidden onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
        </div>
      </div>

      {notice && <p role="status" className="m-0 shrink-0 rounded-[12px] border border-line bg-card px-4 py-2.5 text-sm font-semibold">{notice}</p>}

      <div className="min-h-0 flex-1 overflow-y-auto rounded-[18px] border border-line bg-card p-4 shadow-card sm:p-6">
        <div className="mx-auto max-w-3xl space-y-5">
          <div>
            <div className="flex items-center justify-between text-[13px] text-muted">
              <span>{formatBytes(lib.usedBytes)} of {formatBytes(lib.quotaBytes)} used</span>
              <span>Up to {formatBytes(lib.maxBytes)} each</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-label="Storage used" aria-valuenow={percentUsed} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${percentUsed}%` }} />
            </div>
          </div>

          <button type="button" onClick={() => picker.current?.click()} className={cn("flex w-full flex-col items-center gap-1 rounded-[14px] border-2 border-dashed px-4 py-8 text-center", dragging ? "border-brand-500 bg-brand-500/10" : "border-line-strong hover:bg-sand")}>
            <span className="text-[15px] font-bold">Drop recordings here, or tap to choose</span>
            <span className="text-[13px] text-muted">Works with voice notes from Telegram and WhatsApp, phone recorders, MP3, M4A, WAV and more.{lib.converter ? "" : " (Some types can't be used yet. MP3, M4A and AAC always work.)"}</span>
          </button>

          {sending.map((s) => (
            <div key={s.key} className="rounded-[12px] border border-line p-3">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="min-w-0 truncate font-semibold">{s.name}</span>
                {s.error ? <button type="button" className={smallButton} onClick={() => setSending((x) => x.filter((y) => y.key !== s.key))}>Dismiss</button> : <span className="tabular-nums text-muted">{Math.round(s.fraction * 100)}%</span>}
              </div>
              {s.error ? <p className="m-0 mt-1 text-[13px] text-red-600">{s.error}</p> : (
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-brand-500 transition-[width]" style={{ width: `${Math.round(s.fraction * 100)}%` }} /></div>
              )}
            </div>
          ))}

          {lib.list.length === 0 && !busy && <p className="m-0 text-center text-sm text-muted">No recordings yet. Upload a sermon or a message to get started.</p>}

          <ul className="m-0 list-none space-y-3 p-0">
            {lib.list.map((a) => (
              <li key={a.id} className="rounded-[14px] border border-line p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {renaming === a.id ? (
                    <input autoFocus value={draft} maxLength={160} onChange={(e) => setDraft(e.target.value)} onBlur={() => void saveName(a)} onKeyDown={(e) => { if (e.key === "Enter") void saveName(a); if (e.key === "Escape") setRenaming(null); }} aria-label="Recording name" className="h-9 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-[14px] focus:border-ink/40 focus:outline-none" />
                  ) : (
                    <button type="button" onClick={() => { setRenaming(a.id); setDraft(a.title); }} title="Rename" className="min-w-0 flex-1 truncate text-left text-[15px] font-bold hover:underline">{a.title}</button>
                  )}
                  <span className="text-[12px] tabular-nums text-muted">{[formatLength(a.seconds), formatBytes(a.playBytes || a.originalBytes)].filter(Boolean).join(" · ")}</span>
                </div>

                {a.status === "ready" && a.url && <audio className="mt-2.5 w-full" controls preload="none" src={a.url} />}
                {a.status === "processing" && <p className="m-0 mt-2 text-[13px] text-muted">Getting this ready so it plays everywhere…</p>}
                {a.status === "failed" && <p className="m-0 mt-2 text-[13px] text-red-600">{a.error || "This recording could not be used. Try another file."}</p>}

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {a.status === "ready" && <button type="button" className={smallButton} onClick={() => void share(a)}><Ico name="share" /> Share</button>}
                  {a.shareToken && <button type="button" className={smallButton} onClick={() => void stopSharing(a)}>Stop sharing</button>}
                  {a.status === "ready" && <a className={smallButton} href={audioDownload(a.id, "play")}><Ico name="download" /> MP3</a>}
                  {a.hasOriginal && <a className={smallButton} href={audioDownload(a.id, "original")}><Ico name="download" /> Original</a>}
                  <button type="button" className={cn(smallButton, "text-red-600")} onClick={() => void remove(a)}><Ico name="trash" /> Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
