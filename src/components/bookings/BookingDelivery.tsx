"use client";

import { useEffect, useRef, useState } from "react";
import type { Booking, BookingDelivery as Delivery, DeliveryUploadUrl } from "@/lib/bookings";
import { cn } from "@/lib/utils";

const dark = "inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60";
const field = "w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none";
const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

const MAX_LINKS = 5;

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

async function postJson<T>(path: string, body: object = {}): Promise<{ data: T; message: string }> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("No internet connection. Please try again.");
  }
  const json = (await res.json().catch(() => ({}))) as { data?: T; message?: string; errors?: Record<string, string[]> };
  if (!res.ok || json.data === undefined) throw new Error(json.errors ? Object.values(json.errors)[0]?.[0] : (json.message ?? "Something went wrong."));
  return { data: json.data, message: json.message ?? "Saved." };
}

/* --------------------------------- history --------------------------------- */

/** Every hand-over so far, newest first, with the files, links and the customer's answer. */
export function DeliveryHistory({ booking: b }: { booking: Booking }) {
  if (!b.deliveries.length) return null;
  const providerView = b.viewer === "artisan";
  const list = [...b.deliveries].reverse();

  return (
    <div className="space-y-3">
      {list.map((d, i) => (
        <DeliveryCard key={d.id} delivery={d} latest={i === 0} providerView={providerView} shopName={b.shop.name} />
      ))}
    </div>
  );
}

function DeliveryCard({ delivery: d, latest, providerView, shopName }: { delivery: Delivery; latest: boolean; providerView: boolean; shopName: string }) {
  const [open, setOpen] = useState(latest);
  const badge =
    d.status === "accepted"
      ? { text: "Accepted", cls: "bg-primary-soft text-brand-700" }
      : d.status === "changes_requested"
        ? { text: "Change asked for", cls: "bg-amber-100 text-amber-900" }
        : { text: providerView ? "Waiting for them" : "Check and answer", cls: "bg-sand text-ink-3" };

  return (
    <div className={cn("rounded-xl border", latest ? "border-line-strong" : "border-line")}>
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left" aria-expanded={open}>
        <span>
          <span className="font-semibold">{providerView ? "You handed over" : `${shopName} handed over`}</span>
          <span className="text-muted">
            {" "}
            · #{d.number}
            {d.createdAt ? ` · ${when.format(new Date(d.createdAt))}` : ""}
          </span>
        </span>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", badge.cls)}>{badge.text}</span>
      </button>

      {open ? (
        <div className="space-y-3 border-t border-line px-3.5 py-3">
          {d.message ? <p className="whitespace-pre-line text-ink-3">{d.message}</p> : null}

          {d.files.length ? (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {d.files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-3 py-2">
                  <FileIcon name={f.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{f.name}</span>
                    <span className="block text-xs text-muted">{fileSize(f.size)}</span>
                  </span>
                  <a href={f.url} className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-primary-soft" download>
                    Download
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          {d.links.length ? (
            <ul className="space-y-1.5">
              {d.links.map((l) => (
                <li key={l}>
                  <a href={l} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-2 font-semibold text-brand-700 hover:underline">
                    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M6.5 9.5a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.7.7M9.5 6.5a3 3 0 0 0-4.2 0L3.2 8.6a3 3 0 0 0 4.2 4.2l.7-.7" />
                    </svg>
                    <span className="truncate">{host(l)}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          {d.files.length ? <p className="text-xs text-muted">Download links work for 2 hours. Reload the page for fresh ones.</p> : null}

          {d.status === "changes_requested" && d.response ? (
            <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-amber-900">
              <p className="text-xs font-bold">{providerView ? "They asked for" : "You asked for"}</p>
              <p className="mt-0.5 whitespace-pre-line">{d.response}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "";
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sand text-[10px] font-extrabold tracking-wide text-ink-3" aria-hidden>
      {ext || "FILE"}
    </span>
  );
}

/* ------------------------------ handing over ------------------------------- */

type Upload = { key: string; name: string; size: number; progress: number; id: number | null; error: string | null };

/** Provider: drop files in (they upload straight away), add links and a message, then hand over. */
export function HandOverForm({ booking: b, onDone, onCancel }: { booking: Booking; onDone: (b: Booking, message: string) => void; onCancel?: () => void }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [links, setLinks] = useState<string[]>([""]);
  const [message, setMessage] = useState("");
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<DeliveryUploadUrl | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const latestIsChange = b.deliveries.length > 0 && b.deliveries[b.deliveries.length - 1].status === "changes_requested";

  const uploading = uploads.some((u) => u.id === null && !u.error);
  const ready = uploads.filter((u) => u.id !== null);
  const cleanLinks = links.map((l) => l.trim()).filter(Boolean);

  // Leaving with files mid-upload loses them; warn.
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  async function uploadUrl(fresh = false): Promise<DeliveryUploadUrl> {
    if (!fresh && target.current && new Date(target.current.expiresAt).getTime() - Date.now() > 60_000) return target.current;
    target.current = (await postJson<DeliveryUploadUrl>(`/api/bookings/${b.id}/upload-url`)).data;
    return target.current;
  }

  function patch(key: string, p: Partial<Upload>) {
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)));
  }

  function send(url: string, file: File, key: string): Promise<{ status: number; body: { data?: { id: number }; message?: string; errors?: Record<string, string[]> } }> {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Accept", "application/json");
      xhr.upload.onprogress = (e) => e.lengthComputable && patch(key, { progress: Math.round((e.loaded / e.total) * 100) });
      xhr.onload = () => {
        let body = {};
        try {
          body = JSON.parse(xhr.responseText);
        } catch {
          /* not JSON */
        }
        resolve({ status: xhr.status, body });
      };
      xhr.onerror = () => resolve({ status: 0, body: { message: "The upload stopped. Check your connection and try again." } });
      const form = new FormData();
      form.append("file", file);
      xhr.send(form);
    });
  }

  async function uploadOne(file: File, key: string) {
    try {
      let t = await uploadUrl();
      const maxBytes = t.maxFileMb * 1024 * 1024;
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (file.size > maxBytes) throw new Error(`Over ${t.maxFileMb} MB. Share it with a link instead.`);
      if (!t.extensions.includes(ext)) throw new Error("This file type isn't supported. Zip it or share a link.");

      let res = await send(t.url, file, key);
      if (res.status === 403) {
        // The upload link ran out: get a new one and try once more.
        t = await uploadUrl(true);
        res = await send(t.url, file, key);
      }
      if (res.status !== 201 || !res.body.data) {
        throw new Error(res.body.errors ? Object.values(res.body.errors)[0]?.[0] : res.status === 413 ? `Too big. Share it with a link instead.` : (res.body.message ?? "The upload didn't work."));
      }
      patch(key, { id: res.body.data.id, progress: 100 });
    } catch (e) {
      patch(key, { error: e instanceof Error ? e.message : "The upload didn't work." });
    }
  }

  function add(files: FileList | File[]) {
    const room = 10 - uploads.filter((u) => !u.error).length;
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (Array.from(files).length > list.length) setError("You can hand over up to 10 files. Put the rest in a zip file or a link.");
    for (const file of list) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setUploads((u) => [...u, { key, name: file.name, size: file.size, progress: 0, id: null, error: null }]);
      // One at a time, so a slow connection isn't split between several files.
      queue.current = queue.current.then(() => uploadOne(file, key));
    }
  }

  async function remove(u: Upload) {
    setUploads((list) => list.filter((x) => x.key !== u.key));
    if (u.id !== null) await fetch(`/api/bookings/${b.id}/uploads/${u.id}`, { method: "DELETE", headers: { Accept: "application/json" } }).catch(() => undefined);
  }

  async function handOver() {
    setBusy(true);
    setError("");
    try {
      const { data, message: msg } = await postJson<Booking>(`/api/bookings/${b.id}/deliveries`, {
        message: message.trim() || null,
        links: cleanLinks,
        file_ids: ready.map((u) => u.id),
      });
      onDone(data, msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const canSend = !busy && !uploading && (ready.length > 0 || cleanLinks.length > 0);

  return (
    <div className="rounded-xl border border-line-strong p-3.5">
      <p className="font-semibold">{latestIsChange ? "Hand over the changed work" : "Hand over the work"}</p>
      <p className="text-xs text-muted">Files and links go to the customer. They accept, or ask for a change. You&apos;re paid when they accept.</p>

      {/* Files */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files.length) add(e.dataTransfer.files);
        }}
        className={cn("mt-3 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors", drag ? "border-brand-500 bg-primary-soft" : "border-line-strong bg-paper")}
      >
        <input
          ref={input}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) add(e.target.files);
            e.target.value = "";
          }}
        />
        <svg viewBox="0 0 24 24" className="mx-auto h-7 w-7 text-subtle" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
        </svg>
        <p className="mt-1.5 font-semibold">
          Drop files here or{" "}
          <button type="button" onClick={() => input.current?.click()} className="text-brand-700 underline-offset-4 hover:underline">
            choose files
          </button>
        </p>
        <p className="text-xs text-muted">Up to 10 files, 25 MB each: documents, images, designs, video, audio, zip.</p>
      </div>

      {uploads.length ? (
        <ul className="mt-2.5 space-y-1.5">
          {uploads.map((u) => (
            <li key={u.key} className="rounded-lg border border-line px-3 py-2">
              <div className="flex items-center gap-3">
                <FileIcon name={u.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{u.name}</span>
                  <span className={cn("block text-xs", u.error ? "text-danger-600" : "text-muted")}>
                    {u.error ?? (u.id !== null ? `${fileSize(u.size)} · ready` : u.progress > 0 ? `Uploading ${u.progress}%` : "Waiting…")}
                  </span>
                </span>
                <button type="button" onClick={() => void remove(u)} aria-label={`Remove ${u.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg text-muted hover:bg-sand hover:text-ink">
                  ×
                </button>
              </div>
              {u.id === null && !u.error ? (
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-brand-500 transition-[width] duration-200" style={{ width: `${u.progress}%` }} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Links */}
      <div className="mt-3">
        <span className="mb-1.5 block text-sm font-semibold">
          Links <span className="font-normal text-muted">(Google Drive, Figma, a website…)</span>
        </span>
        <div className="space-y-2">
          {links.map((l, n) => (
            <div key={n} className="flex items-center gap-2">
              <input
                value={l}
                type="url"
                inputMode="url"
                maxLength={500}
                onChange={(e) => setLinks((list) => list.map((x, i) => (i === n ? e.target.value : x)))}
                placeholder="https://drive.google.com/…"
                aria-label={`Link ${n + 1}`}
                className={cn(field, "min-w-0 flex-1")}
              />
              {links.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setLinks((list) => list.filter((_, i) => i !== n))}
                  aria-label="Remove link"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg text-muted hover:bg-sand hover:text-ink"
                >
                  ×
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {links.length < MAX_LINKS ? (
          <button type="button" onClick={() => setLinks((list) => [...list, ""])} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">
            + Add a link
          </button>
        ) : null}
        <p className="mt-1 text-xs text-muted">Make sure the customer can open them without asking you for access.</p>
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">
          Message <span className="font-normal text-muted">(optional)</span>
        </span>
        <textarea
          rows={2}
          value={message}
          maxLength={2000}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={latestIsChange ? "e.g. I made the brown warmer and the text bigger, as you asked." : "e.g. Here's your logo in all formats, and the flyer ready to print."}
          className={field}
        />
      </label>

      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!canSend} onClick={() => void handOver()} className={dark}>
          {busy ? "Handing over…" : uploading ? "Uploading…" : "Hand over"}
        </button>
        {onCancel ? (
          <button type="button" onClick={onCancel} className="px-3 font-semibold text-muted hover:text-ink">
            Back
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------ asking for a change ------------------------------ */

export function ChangeForm({ booking: b, onDone, onCancel }: { booking: Booking; onDone: (b: Booking, message: string) => void; onCancel: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const left = b.changes.allowed - b.changes.used;

  async function send() {
    setBusy(true);
    setError("");
    try {
      const { data, message } = await postJson<Booking>(`/api/bookings/${b.id}/changes`, { message: text.trim() });
      onDone(data, message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line-strong p-3.5">
      <p className="font-semibold">Ask for a change</p>
      <p className="text-xs text-muted">
        You have {left} of {b.changes.allowed} round{b.changes.allowed === 1 ? "" : "s"} of changes left. Be specific, and keep to what you agreed. The money stays held
        until you accept.
      </p>
      <textarea
        rows={3}
        value={text}
        maxLength={2000}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. Please make the brown warmer, and the bakery name bigger on the flyer."
        className={cn(field, "mt-2.5")}
      />
      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
      <div className="mt-2.5 flex gap-2">
        <button type="button" disabled={busy || text.trim().length < 10} onClick={() => void send()} className={dark}>
          {busy ? "Sending…" : "Send"}
        </button>
        <button type="button" onClick={onCancel} className="px-3 font-semibold text-muted hover:text-ink">
          Back
        </button>
      </div>
    </div>
  );
}
