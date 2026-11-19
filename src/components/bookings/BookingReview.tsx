"use client";

import { useEffect, useRef, useState } from "react";
import { StarPicker, Stars } from "@/components/reviews/Stars";
import type { Booking } from "@/lib/bookings";
import { cn } from "@/lib/utils";

const MAX_PHOTOS = 4;
const field = "w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-sm focus:border-ink/40 focus:outline-none";

type Photo = { id: string; file: File; url: string };

/**
 * After the job: the customer rates it (stars, a few words, photos of the work) and can change it
 * for 7 days. The artisan sees the review and can reply once, publicly.
 */
export function BookingReview({
  booking: b,
  autoOpen = false,
  onUpdated,
}: {
  booking: Booking;
  autoOpen?: boolean;
  onUpdated: (b: Booking, message: string) => void;
}) {
  const artisanView = b.viewer === "artisan";
  const r = b.review;
  const [open, setOpen] = useState(autoOpen && b.can.review && !r);
  const box = useRef<HTMLDivElement>(null);

  // Arrived from the "Rate them" email: bring the form into view.
  useEffect(() => {
    if (autoOpen && box.current) box.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [autoOpen]);

  if (b.status !== "completed" || (!r && !b.can.review)) return null;

  return (
    <div ref={box} className="space-y-3 border-t border-line px-4 py-4 text-sm sm:px-5">
      {open ? (
        <ReviewForm booking={b} onCancel={() => setOpen(false)} onSaved={(next, message) => {
            setOpen(false);
            onUpdated(next, message);
          }} />
      ) : r ? (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">{artisanView ? `${b.customer.name}'s review` : "Your review"}</p>
            {b.can.review ? (
              <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-muted hover:text-ink">
                Change
              </button>
            ) : null}
          </div>
          <Stars value={r.rating} className="mt-1 text-base" />
          {r.comment ? <p className="mt-1.5 whitespace-pre-line text-ink-3">{r.comment}</p> : null}
          {r.photos.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {r.photos.map((p) => (
                <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className="block h-16 w-16 overflow-hidden rounded-xl bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="Photo of the finished work" className="h-full w-full object-cover" />
                </a>
              ))}
            </div>
          ) : null}
          {r.reply ? (
            <p className="mt-2.5 rounded-xl bg-sand px-3.5 py-2.5">
              <span className="block text-xs text-muted">{artisanView ? "Your reply" : `${b.shop.name}'s reply`}</span>
              {r.reply}
            </p>
          ) : null}
          {b.can.reply ? <ReplyForm booking={b} reviewId={r.id} onUpdated={onUpdated} /> : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFF8DC] px-3.5 py-3">
          <p className="text-[#5C4400]">
            <span className="font-semibold">How did it go?</span> Your review helps others choose, and helps good artisans get found.
          </p>
          <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 font-semibold text-white">
            Rate {b.shop.name}
          </button>
        </div>
      )}
    </div>
  );
}

function ReviewForm({ booking: b, onCancel, onSaved }: { booking: Booking; onCancel: () => void; onSaved: (b: Booking, message: string) => void }) {
  const [rating, setRating] = useState(b.review?.rating ?? 0);
  const [comment, setComment] = useState(b.review?.comment ?? "");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  function add(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    const added = files.slice(0, MAX_PHOTOS - photos.length).map((file) => ({ id: `${file.name}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file) }));
    setPhotos((p) => [...p, ...added]);
    if (input.current) input.current.value = "";
  }

  async function send() {
    if (!rating) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("rating", String(rating));
    if (comment.trim()) body.append("comment", comment.trim());
    photos.forEach((p) => body.append("photos[]", p.file));
    try {
      const res = await fetch(`/api/bookings/${b.id}/review`, { method: "POST", headers: { Accept: "application/json" }, body });
      const data = (await res.json().catch(() => ({}))) as { data?: Booking; message?: string; errors?: Record<string, string[]> };
      if (!res.ok || !data.data) throw new Error(data.errors ? Object.values(data.errors)[0]?.[0] : data.message ?? "Something went wrong.");
      onSaved(data.data, data.message ?? "Thanks for your review!");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line-strong p-3.5">
      <p className="font-semibold">{b.review ? "Change your review" : `Rate ${b.shop.name}`}</p>
      <div className="mt-2">
        <StarPicker value={rating} onChange={setRating} />
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">Tell others about the work (optional)</span>
        <textarea
          rows={3}
          value={comment}
          maxLength={1000}
          onChange={(e) => setComment(e.target.value)}
          placeholder="e.g. Neat stitching, delivered on the day promised, fair price."
          className={field}
        />
      </label>

      <div className="mt-3">
        <p className="text-sm font-semibold">Photos of the finished work (optional)</p>
        {b.review?.photos.length && !photos.length ? <p className="text-xs text-muted">Adding photos replaces the ones you added before.</p> : null}
        <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
        <div className="mt-2 flex flex-wrap gap-2">
          {photos.map((p) => (
            <div key={p.id} className="relative h-16 w-16 overflow-hidden rounded-xl bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => {
                  URL.revokeObjectURL(p.url);
                  setPhotos((list) => list.filter((x) => x.id !== p.id));
                }}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink/70 text-xs text-white"
              >
                ×
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS ? (
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-line-strong text-2xl text-muted hover:border-ink/30 hover:text-ink"
              aria-label="Add photos"
            >
              +
            </button>
          ) : null}
        </div>
      </div>

      {error ? <p className="mt-2 text-danger-600">{error}</p> : null}
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={busy || !rating} onClick={() => void send()} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 font-semibold text-white disabled:opacity-60">
          {busy ? "Sending…" : b.review ? "Save review" : "Post review"}
        </button>
        <button type="button" onClick={onCancel} className="px-3 font-semibold text-muted hover:text-ink">
          Back
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">Your first name and last initial show with your review. You can change it for 7 days.</p>
    </div>
  );
}

function ReplyForm({ booking: b, reviewId, onUpdated }: { booking: Booking; reviewId: number; onUpdated: (b: Booking, message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/reviews/${reviewId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ reply: text.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
      if (!res.ok) throw new Error(data.errors ? Object.values(data.errors)[0]?.[0] : data.message ?? "Something went wrong.");
      const fresh = await fetch(`/api/bookings/${b.id}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      const next = (await fresh.json()) as { data?: Booking };
      if (next.data) onUpdated(next.data, "Reply posted.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-2.5 text-sm font-semibold text-brand-700 hover:underline">
        Reply publicly
      </button>
    );
  }
  return (
    <div className="mt-2.5">
      <textarea
        rows={2}
        value={text}
        maxLength={1000}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. Thank you! Glad you liked it, see you next time."
        className={field}
      />
      <p className="mt-1 text-xs text-muted">Everyone can see your reply, and you can only reply once.</p>
      {error ? <p className="mt-1 text-danger-600">{error}</p> : null}
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={busy || text.trim().length < 2} onClick={() => void send()} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 font-semibold text-white disabled:opacity-60">
          {busy ? "Posting…" : "Post reply"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-2 font-semibold text-muted hover:text-ink">
          Back
        </button>
      </div>
    </div>
  );
}
