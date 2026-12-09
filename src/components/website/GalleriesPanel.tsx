"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStatus } from "@/lib/session";
import { shrinkImage } from "@/lib/shrink-image";
import { SiteError } from "@/lib/site-builder";
import {
  addGallery,
  deleteGallery,
  deleteGalleryPhoto,
  fetchGalleries,
  GALLERY_PHOTO_TYPES,
  saveGallery,
  uploadGalleryPhoto,
  type Gallery,
  type GalleryDownload,
  type GalleryInput,
} from "@/lib/site-galleries";

type Upload = { key: string; name: string; progress: number; state: "waiting" | "sending" | "done" | "failed"; note?: string };

const DOWNLOADS: { key: GalleryDownload; label: string; hint: string }[] = [
  { key: "off", label: "No downloads", hint: "People can look, not save." },
  { key: "web", label: "Web size", hint: "Light and sharp on screen. Good for sharing." },
  { key: "original", label: "Original", hint: "The full file you uploaded." },
];

const small = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/40 disabled:opacity-50";
const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[15px] outline-none focus:border-ink";

/** How many pictures at once. Three keeps a phone's data connection busy without choking it. */
const AT_ONCE = 3;

function day(date: string | null) {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

const pictures = (n: number) => `${n} ${n === 1 ? "picture" : "pictures"}`;

/** The optional PIN for one project: 4 to 6 digits, shown back to the photographer so they can tell the client. */
function PinField({ pin, busy, onSave }: { pin: string | null; busy: boolean; onSave: (pin: string | null) => void }) {
  const [draft, setDraft] = useState(pin ?? "");
  const valid = /^\d{4,6}$/.test(draft);

  return (
    <div className="mt-4 border-t border-line pt-4">
      <label htmlFor="gallery-pin" className="text-[14px] font-bold">PIN <span className="font-normal text-muted">(optional)</span></label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input id="gallery-pin" value={draft} inputMode="numeric" autoComplete="off" maxLength={6} placeholder="4 to 6 digits" onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))} className={cn(field, "w-40 tracking-[0.2em]")} />
        <button type="button" disabled={busy || !valid || draft === (pin ?? "")} onClick={() => onSave(draft)} className={cn(small, "h-11")}>{pin ? "Change PIN" : "Set PIN"}</button>
        {pin && <button type="button" disabled={busy} onClick={() => { setDraft(""); onSave(null); }} className={cn(small, "h-11")}>Remove PIN</button>}
      </div>
      <p className="mt-2 text-[13px] text-muted">{pin ? "People must enter this PIN to see the pictures. Tell your client the PIN separately from the link. Changing it signs everyone out." : "Ask for a PIN before anyone can see the pictures."}</p>
    </div>
  );
}

/** Client galleries: make a project, add the pictures, choose what people may download, share the link. */
export function GalleriesPanel() {
  const session = useSessionStatus();
  const [galleries, setGalleries] = useState<Gallery[] | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/galleries")}`);
    if (session !== "authenticated") return;
    let live = true;
    fetchGalleries()
      .then((list) => live && setGalleries(list))
      .catch((e) => live && setError(e instanceof Error ? e.message : "We couldn't load your galleries."));
    return () => {
      live = false;
    };
  }, [session]);

  const open = galleries?.find((g) => g.id === openId) ?? null;
  const uploading = uploads.some((u) => u.state === "waiting" || u.state === "sending");

  function say(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice((now) => (now === message ? "" : now)), 6000);
  }

  function replace(next: Gallery) {
    setGalleries((list) => list && list.map((g) => (g.id === next.id ? next : g)));
  }

  function change(id: number, fn: (g: Gallery) => Gallery) {
    setGalleries((list) => list && list.map((g) => (g.id === id ? fn(g) : g)));
  }

  /** Runs one change on the server, then shows what it says the project now looks like. */
  async function update(g: Gallery, input: GalleryInput, done?: string) {
    setBusy(true);
    try {
      replace(await saveGallery(g.id, input));
      if (done) say(done);
    } catch (e) {
      say(e instanceof Error ? e.message : "That did not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const made = await addGallery({ title: title.trim(), ...(date ? { event_date: date } : {}) });
      setGalleries((list) => [made, ...(list ?? [])]);
      setTitle("");
      setDate("");
      setOpenId(made.id);
    } catch (err) {
      say(err instanceof Error ? err.message : "We couldn't start that project.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(g: Gallery) {
    if (!window.confirm(`Delete "${g.title}" and its ${pictures(g.photoCount)}? The link stops working and this cannot be undone.`)) return;
    setBusy(true);
    try {
      await deleteGallery(g.id);
      setGalleries((list) => list && list.filter((x) => x.id !== g.id));
      setOpenId(null);
    } catch (err) {
      say(err instanceof Error ? err.message : "We couldn't delete that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(g: Gallery, photoId: number) {
    setBusy(true);
    try {
      replace(await deleteGalleryPhoto(g.id, photoId));
    } catch (err) {
      say(err instanceof Error ? err.message : "We couldn't remove that picture.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied. Send it to your client.");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  async function addFiles(list: File[]) {
    const g = open;
    if (!g || uploading || list.length === 0) return;

    const usable = list.filter((f) => GALLERY_PHOTO_TYPES.test(f.type));
    const room = Math.max(0, g.photoLimit - g.photoCount);
    const chosen = usable.slice(0, room);
    const notes: string[] = [];
    if (list.length > usable.length) notes.push(`${list.length - usable.length} skipped: only JPG, PNG and WebP pictures work.`);
    if (usable.length > chosen.length) notes.push(`${usable.length - chosen.length} not added: this project holds ${g.photoLimit} pictures.`);
    if (chosen.length === 0) {
      if (notes.length) say(notes.join(" "));
      return;
    }

    const stamp = Date.now();
    const items: Upload[] = chosen.map((file, i) => ({ key: `${stamp}-${i}`, name: file.name, progress: 0, state: "waiting" }));
    setUploads((prev) => [...prev.filter((u) => u.state === "failed"), ...items]);

    const patch = (key: string, next: Partial<Upload>) => setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, ...next } : u)));
    let shrunk = 0;

    async function sendOne(file: File, key: string) {
      patch(key, { state: "sending" });
      try {
        let sent;
        try {
          sent = await uploadGalleryPhoto(g!.id, file, (p) => patch(key, { progress: p }));
        } catch (e) {
          // The server (or the web server in front of it) turned the file away for size: send a smaller copy instead.
          const tooBig = e instanceof SiteError && (e.status === 413 || (e.status === 422 && /required|failed to upload/i.test(e.errors.photo?.[0] ?? "")));
          if (!tooBig) throw e;
          const smaller = await shrinkImage(file);
          if (smaller === file) throw new SiteError("This picture is too big for our server. Try a smaller one.");
          patch(key, { progress: 0 });
          sent = await uploadGalleryPhoto(g!.id, smaller, (p) => patch(key, { progress: p }));
          shrunk += 1;
        }
        change(g!.id, (cur) => ({
          ...cur,
          photos: [...cur.photos, { id: sent.id, url: sent.url, width: sent.width, height: sent.height }],
          photoCount: sent.photoCount,
          cover: cur.cover ?? sent.url,
        }));
        patch(key, { state: "done", progress: 1 });
      } catch (e) {
        patch(key, { state: "failed", note: e instanceof Error ? e.message : "That picture could not be saved." });
      }
    }

    let next = 0;
    const worker = async () => {
      while (next < chosen.length) {
        const i = next++;
        await sendOne(chosen[i], items[i].key);
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, chosen.length) }, worker));

    setUploads((prev) => prev.filter((u) => u.state === "failed"));
    if (shrunk > 0) notes.push(`${shrunk} ${shrunk === 1 ? "picture was" : "pictures were"} sent at web size because the original was too large for our server.`);
    if (notes.length) say(notes.join(" "));
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    void addFiles(files);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    void addFiles(Array.from(e.dataTransfer.files));
  }

  /* ------------------------------- one project ------------------------------- */

  if (open) {
    const full = open.photoCount >= open.photoLimit;
    const percent = Math.min(100, Math.round((open.photoCount / Math.max(1, open.photoLimit)) * 100));

    return (
      <div className="mx-auto max-w-4xl">
        <button type="button" onClick={() => { setOpenId(null); setUploads([]); }} className="text-sm font-semibold text-muted hover:text-ink">← All projects</button>

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 basis-64">
            <span className="text-[13px] font-semibold text-muted">Project name</span>
            <input
              key={`t${open.id}`}
              defaultValue={open.title}
              maxLength={120}
              aria-label="Project name"
              onBlur={(e) => {
                const value = e.target.value.trim();
                if (!value) e.target.value = open.title;
                else if (value !== open.title) void update(open, { title: value }, "Saved.");
              }}
              className={cn(field, "text-[18px] font-bold")}
            />
          </label>
          <label>
            <span className="text-[13px] font-semibold text-muted">Event date</span>
            <input
              key={`d${open.id}`}
              type="date"
              defaultValue={open.eventDate ?? ""}
              aria-label="Event date"
              onChange={(e) => void update(open, { event_date: e.target.value || null })}
              className={cn(field, "w-auto")}
            />
          </label>
        </div>

        {/* Share */}
        <section className="mt-5 rounded-[16px] border border-line bg-card p-4" aria-label="Share this project">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold">Share with your client</h2>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={open.isActive} disabled={busy} onChange={(e) => void update(open, { is_active: e.target.checked }, e.target.checked ? "The link is on." : "The link is off. Nobody can open it.")} className="size-4" />
              Link is on
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <input readOnly value={open.shareUrl} aria-label="Private link" onFocus={(e) => e.currentTarget.select()} className={cn(field, "min-w-0 flex-1 basis-64 text-[14px] text-muted", !open.isActive && "line-through opacity-60")} />
            <button type="button" onClick={() => void copy(open.shareUrl)} className={cn(small, "bg-ink text-white hover:bg-ink-3")}>Copy link</button>
          </div>
          <p className="mt-2 text-[13px] text-muted">Anyone with this link can see the pictures{open.pin ? " once they enter the PIN" : ""}. Your client can pass it on.</p>

          <PinField key={`p${open.id}-${open.pin ?? ""}`} pin={open.pin} busy={busy} onSave={(pin) => void update(open, { pin }, pin ? "PIN saved." : "PIN removed.")} />

          <div className="mt-4 border-t border-line pt-4">
            <label htmlFor="gallery-expiry" className="text-[14px] font-bold">Link stops working after <span className="font-normal text-muted">(optional)</span></label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input id="gallery-expiry" key={`x${open.id}-${open.expiresAt ?? ""}`} type="date" min={new Date().toLocaleDateString("en-CA")} defaultValue={open.expiresAt ?? ""} onChange={(e) => e.target.value && void update(open, { expires_at: e.target.value }, "Saved.")} className={cn(field, "w-auto")} />
              {open.expiresAt && <button type="button" disabled={busy} onClick={() => void update(open, { expires_at: null }, "The link no longer expires.")} className={cn(small, "h-11")}>No end date</button>}
            </div>
            {open.isExpired && <p className="mt-2 text-[13px] font-semibold text-amber-600">This link has expired and nobody can open it. Pick a later day to open it again.</p>}
          </div>
        </section>

        {/* Downloads */}
        <section className="mt-4 rounded-[16px] border border-line bg-card p-4" aria-label="Downloads">
          <h2 className="text-[16px] font-bold">What can people download?</h2>
          <div role="radiogroup" aria-label="Download setting" className="mt-3 grid gap-2 sm:grid-cols-3">
            {DOWNLOADS.map((d) => (
              <button key={d.key} type="button" role="radio" aria-checked={open.download === d.key} disabled={busy} onClick={() => open.download !== d.key && void update(open, { download: d.key }, "Saved.")} className={cn("rounded-[12px] border p-3 text-left disabled:opacity-60", open.download === d.key ? "border-ink bg-ink/5" : "border-line-strong hover:border-ink/40")}>
                <span className="block text-[15px] font-bold">{d.label}</span>
                <span className="mt-0.5 block text-[13px] text-muted">{d.hint}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Pictures */}
        <section className="mt-4 rounded-[16px] border border-line bg-card p-4" aria-label="Pictures">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-bold">Pictures</h2>
            <p className="text-sm font-semibold tabular-nums">{open.photoCount} of {open.photoLimit} pictures</p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuemin={0} aria-valuemax={open.photoLimit} aria-valuenow={open.photoCount} aria-label="Space used">
            <div className={cn("h-full rounded-full", full ? "bg-amber-500" : "bg-ink")} style={{ width: `${percent}%` }} />
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); if (!full && !uploading) setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn("mt-4 rounded-[14px] border-2 border-dashed p-6 text-center", dragging ? "border-ink bg-ink/5" : "border-line-strong")}
          >
            <p className="text-[15px] font-semibold">{full ? "This project is full." : uploading ? "Sending your pictures…" : "Drop pictures here"}</p>
            <p className="mt-1 text-[13px] text-muted">
              {full ? "To add more, take some out. More room will be available soon." : `JPG, PNG or WebP. Up to ${open.photoLimit - open.photoCount} more.`}
            </p>
            <input ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={onPick} className="sr-only" tabIndex={-1} aria-hidden="true" />
            <button type="button" disabled={full || uploading} onClick={() => picker.current?.click()} className={cn(small, "mt-3 bg-ink text-white hover:bg-ink-3")}>Choose pictures</button>
          </div>

          {uploads.length > 0 && (
            <ul className="mt-3 space-y-2" aria-live="polite">
              {uploads.map((u) => (
                <li key={u.key} className="rounded-[10px] bg-sand px-3 py-2">
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="min-w-0 truncate font-semibold">{u.name}</span>
                    <span className={cn("shrink-0", u.state === "failed" ? "text-red-600" : "text-muted")}>
                      {u.state === "waiting" ? "Waiting" : u.state === "sending" ? `${Math.round(u.progress * 100)}%` : u.state === "done" ? "Done" : "Failed"}
                    </span>
                  </div>
                  {u.state === "failed" ? (
                    <div className="mt-1 flex items-start justify-between gap-3 text-[13px] text-red-600">
                      <span>{u.note}</span>
                      <button type="button" onClick={() => setUploads((prev) => prev.filter((x) => x.key !== u.key))} className="shrink-0 font-semibold underline">Dismiss</button>
                    </div>
                  ) : (
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-ink transition-[width]" style={{ width: `${Math.round(u.progress * 100)}%` }} /></div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {open.photos.length > 0 && (
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {open.photos.map((p, i) => (
                <li key={p.id} className="relative aspect-square overflow-hidden rounded-[10px] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Picture ${i + 1}`} loading="lazy" className="size-full object-cover" />
                  <button type="button" disabled={busy || uploading} onClick={() => void removePhoto(open, p.id)} aria-label={`Remove picture ${i + 1}`} title="Remove" className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-black/60 text-[18px] leading-none text-white hover:bg-black/80 disabled:opacity-50">×</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-6 border-t border-line pt-4">
          <button type="button" disabled={busy || uploading} onClick={() => void remove(open)} className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50">Delete this project</button>
        </div>

        {notice && <p role="status" className="fixed bottom-5 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-center text-sm font-medium text-white shadow-lift">{notice}</p>}
      </div>
    );
  }

  /* --------------------------------- the list --------------------------------- */

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">← Your website</Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Client galleries</h1>
      <p className="mt-1 text-sm text-muted">Make a project for each shoot, add the pictures, and send your client a private link. They can share it with family and friends.</p>

      <form onSubmit={create} className="mt-5 flex flex-wrap items-end gap-2 rounded-[16px] border border-line bg-card p-4">
        <label className="min-w-0 flex-1 basis-56">
          <span className="text-[13px] font-semibold text-muted">New project</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Tolu's 30th birthday" className={field} />
        </label>
        <label>
          <span className="text-[13px] font-semibold text-muted">Date (optional)</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={cn(field, "w-auto")} />
        </label>
        <button type="submit" disabled={busy || !title.trim()} className={cn(small, "h-11 bg-ink text-white hover:bg-ink-3")}>Start project</button>
      </form>

      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {!error && !galleries && <p className="mt-4 text-sm text-muted">Loading…</p>}

      {galleries && galleries.length === 0 && (
        <div className="mt-6 rounded-[16px] border border-dashed border-line-strong p-8 text-center text-sm text-muted">No projects yet. Start one above, then add your pictures.</div>
      )}

      <ul className="mt-4 space-y-3">
        {galleries?.map((g) => (
          <li key={g.id}>
            <button type="button" onClick={() => setOpenId(g.id)} className="flex w-full items-center gap-4 rounded-[16px] border border-line bg-card p-3 text-left hover:border-ink/40">
              <span className="size-16 shrink-0 overflow-hidden rounded-[10px] bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.cover && <img src={g.cover} alt="" loading="lazy" className="size-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-bold">{g.title}</span>
                <span className="block text-[13px] text-muted">
                  {g.photoCount} of {g.photoLimit} pictures{g.eventDate ? ` · ${day(g.eventDate)}` : ""}{g.pin ? " · PIN" : ""}
                </span>
              </span>
              <span className={cn("shrink-0 rounded-full px-3 py-1 text-[12px] font-bold", g.isExpired ? "bg-amber-100 text-amber-900" : g.isActive ? "bg-green-100 text-green-900" : "bg-zinc-200 text-zinc-700")}>{g.isExpired ? "Expired" : g.isActive ? "Link on" : "Link off"}</span>
            </button>
          </li>
        ))}
      </ul>

      {notice && <p role="status" className="fixed bottom-5 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-center text-sm font-medium text-white shadow-lift">{notice}</p>}
    </div>
  );
}
