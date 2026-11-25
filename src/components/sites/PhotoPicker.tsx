"use client";

import { useEffect, useRef, useState } from "react";
import { SiteError, uploadSitePhoto, type SiteContent, type SiteImage, type SiteOptions, type StockPhoto } from "@/lib/sites";
import { cn } from "@/lib/utils";

/**
 * Choosing the photo for a spot on a template: one of their business photos or a new upload,
 * then a tap on the photo to choose the part that must stay in view (faces, the work) when the
 * photo is cropped to fit a phone or a wide screen.
 */

export function slotName(slot: string): string {
  if (slot === "hero") return "Top of the page";
  if (slot === "hero2") return "Top of the page, 2nd photo";
  if (slot === "hero3") return "Top of the page, 3rd photo";
  if (slot === "about") return "About";
  const m = /^offer(\d)$/.exec(slot);
  return m ? `Service ${Number(m[1]) + 1}` : slot;
}

type Picked = { kind: SiteImage["kind"]; ref: string; url: string; x: number; y: number };

export function PhotoPicker({ slot, value, photos, stock = [], onSave, onClose }: { slot: string; value: SiteImage | undefined; photos: SiteOptions["photos"]; stock?: StockPhoto[]; onSave: (img: SiteImage | null) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<Picked | null>(value?.url ? { kind: value.kind, ref: value.ref, url: value.url, x: value.x, y: value.y } : null);
  const [uploads, setUploads] = useState<{ path: string; url: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  async function upload(f: File) {
    setBusy(true);
    setError("");
    try {
      // The top of the page and services fill wide screens, so they're kept bigger.
      const up = await uploadSitePhoto(f, "wide");
      setUploads((u) => [up, ...u]);
      setPicked({ kind: "upload", ref: up.path, url: up.url, x: 50, y: 50 });
    } catch (e) {
      setError(e instanceof SiteError ? e.message : "We couldn't upload that photo. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function focus(e: React.MouseEvent<HTMLDivElement>) {
    if (!picked) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - box.left) / box.width) * 100);
    const y = Math.round(((e.clientY - box.top) / box.height) * 100);
    setPicked({ ...picked, x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
  }

  const pos = picked ? `${picked.x}% ${picked.y}%` : "50% 50%";
  const tile = (on: boolean) => cn("relative aspect-square overflow-hidden rounded-lg", on ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line hover:ring-ink/40");

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal aria-label={`Photo: ${slotName(slot)}`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0" />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[17px] font-extrabold">Change photo</h2>
            <p className="text-xs text-muted">{slotName(slot)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-sand">
            ×
          </button>
        </div>

        <div className="grid gap-6 overflow-y-auto p-5 md:grid-cols-[1.15fr_1fr]">
          {/* The chosen photo: tap to set what stays in view */}
          <div>
            {picked ? (
              <>
                <div onClick={focus} className="relative cursor-crosshair overflow-hidden rounded-xl bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={picked.url} alt="" className="block max-h-[320px] w-full object-contain" draggable={false} />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_rgb(0_0_0/0.35)]"
                    style={{ left: `${picked.x}%`, top: `${picked.y}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted">Tap the part that must always show, like a face or the finished work.</p>
                <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={picked.url} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" style={{ objectPosition: pos }} />
                    <figcaption className="mt-1 text-[11px] text-muted">Computer</figcaption>
                  </figure>
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={picked.url} alt="" className="aspect-[4/5] w-full rounded-lg object-cover" style={{ objectPosition: pos }} />
                    <figcaption className="mt-1 text-[11px] text-muted">Phone</figcaption>
                  </figure>
                </div>
              </>
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-sand p-6 text-center text-sm text-muted">Choose a photo, or upload one.</div>
            )}
          </div>

          {/* Where it comes from */}
          <div>
            <input
              ref={file}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void upload(f);
              }}
            />
            <button type="button" onClick={() => file.current?.click()} disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-ink/30 text-sm font-bold hover:border-ink disabled:opacity-60">
              {busy ? "Uploading…" : "Upload a photo"}
            </button>
            <p className="mt-1.5 text-[11px] text-muted">JPG, PNG or WebP, up to 10MB. Wide photos look best at the top.</p>
            {error ? <p className="mt-2 text-sm font-medium text-danger-600">{error}</p> : null}

            {uploads.length ? (
              <>
                <p className="mb-2 mt-5 text-sm font-semibold">Uploaded now</p>
                <div className="grid grid-cols-4 gap-2">
                  {uploads.map((u) => (
                    <button key={u.path} type="button" onClick={() => setPicked({ kind: "upload", ref: u.path, url: u.url, x: 50, y: 50 })} className={tile(picked?.ref === u.path)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={u.url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            <p className="mb-2 mt-5 text-sm font-semibold">Your business photos</p>
            {photos.length ? (
              <div className="grid grid-cols-4 gap-2">
                {photos.map((p) =>
                  p.url ? (
                    <button key={p.id} type="button" onClick={() => setPicked({ kind: "shop", ref: String(p.id), url: p.url!, x: 50, y: 50 })} className={tile(picked?.kind === "shop" && picked.ref === String(p.id))}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ) : null,
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">No photos on your business page yet. Upload one above.</p>
            )}

            {stock.length ? (
              <>
                <p className="mb-1 mt-5 text-sm font-semibold">Stock photos for your trade</p>
                <p className="mb-2 text-[11px] text-muted">Free to use on your website. Your own photos build more trust, so swap them in when you can.</p>
                <div className="grid grid-cols-4 gap-2">
                  {stock.map((p) =>
                    p.url ? (
                      <button key={p.id} type="button" title={p.alt ?? undefined} onClick={() => setPicked({ kind: "stock", ref: String(p.id), url: p.url!, x: 50, y: 50 })} className={tile(picked?.kind === "stock" && picked.ref === String(p.id))}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={p.alt ?? ""} className="h-full w-full object-cover" />
                      </button>
                    ) : null,
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4">
          {value ? (
            <button type="button" onClick={() => onSave(null)} className="text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
              Use the template&apos;s photo
            </button>
          ) : null}
          <span className="flex-1" />
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-4 text-sm font-semibold hover:bg-sand">
            Cancel
          </button>
          <button type="button" disabled={!picked} onClick={() => picked && onSave({ kind: picked.kind, ref: picked.ref, x: picked.x, y: picked.y, url: picked.url })} className="h-11 rounded-xl bg-ink px-5 text-sm font-bold text-white disabled:opacity-40">
            Use this photo
          </button>
        </div>
      </div>
    </div>
  );
}

/** The top of the page on a template: its photos and how dark they are behind the words. */
export function HeroPhotos({ draft, onPick, onShade }: { draft: SiteContent; onPick: (slot: string) => void; onShade: (v: number | null) => void }) {
  const three = (draft.heroDesign ?? (draft.template === "svc-clean" ? "centered" : null)) === "centered";
  const slots = three ? ["hero", "hero2", "hero3"] : ["hero"];
  const shade = draft.heroShade;
  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1.5 block text-sm font-semibold">{three ? "Photos" : "Photo"}</span>
        <div className="grid grid-cols-3 gap-2">
          {slots.map((s) => {
            const img = draft.images?.[s];
            return (
              <button key={s} type="button" onClick={() => onPick(s)} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-sand ring-1 ring-line hover:ring-ink/40">
                {img?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img.url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${img.x}% ${img.y}%` }} />
                ) : (
                  <span className="flex h-full items-center justify-center px-2 text-center text-[11px] text-muted">Template&apos;s choice</span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">Change</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-muted">Or point at the photo on the preview and tap Change photo.</p>
      </div>
      {!three ? (
        <div>
          <span className="mb-1.5 flex items-center justify-between text-sm font-semibold">
            Darken the photo
            <span className="text-xs font-medium text-muted">{shade === null || shade === undefined ? "Template's" : `${shade}%`}</span>
          </span>
          <input type="range" min={0} max={85} step={5} value={shade ?? 40} onChange={(e) => onShade(Number(e.target.value))} className="w-full accent-[var(--color-ink)]" />
          <p className="mt-1 text-xs text-muted">More darkening makes the words easier to read on busy photos.</p>
          {shade !== null && shade !== undefined ? (
            <button type="button" onClick={() => onShade(null)} className="mt-1 text-xs font-semibold text-muted underline underline-offset-4">
              Back to the template&apos;s
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
