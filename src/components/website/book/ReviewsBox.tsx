"use client";

import { useEffect, useState } from "react";
import { fetchReviews, sendReview, type ReviewList } from "@/lib/book-reviews";
import { Star, Stars } from "./Stars";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] text-ink placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const dateOf = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** What readers say about the book, and a short form for the reader to add their own. */
export function ReviewsBox({ token, pin }: { token: string; pin: string }) {
  const [list, setList] = useState<ReviewList | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    fetchReviews(token, pin).then((l) => live && setList(l)).catch(() => {});
    return () => {
      live = false;
    };
  }, [token, pin]);

  if (!list) return null;
  if (list.count === 0 && !list.canReview) return null;

  function begin() {
    setName(list?.mine?.name ?? "");
    setRating(list?.mine?.rating ?? 0);
    setComment(list?.mine?.comment ?? "");
    setErr("");
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) return setErr("Choose a star rating.");
    setBusy(true);
    setErr("");
    try {
      setList(await sendReview(token, pin, { name: name.trim(), rating, comment: comment.trim() }));
      setOpen(false);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Your review could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Reviews" className="border-t border-line pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-xs font-bold uppercase tracking-wide text-muted">Reviews</h2>
        {list.average !== null && (
          <span className="flex items-center gap-1.5 text-sm">
            <Stars value={list.average} />
            <span className="font-semibold">{list.average.toFixed(1)}</span>
            <span className="text-muted">({list.count})</span>
          </span>
        )}
      </div>

      {list.canReview && !open && (
        <button type="button" onClick={begin} className="mt-3 inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40">
          {list.mine ? "Change your review" : "Write a review"}
        </button>
      )}

      {open && (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-3 rounded-[12px] border border-line p-3">
          <div role="radiogroup" aria-label="Your rating" className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n === 1 ? "" : "s"}`} onClick={() => setRating(n)} className="p-0.5">
                <Star filled={rating >= n} size={28} />
              </button>
            ))}
          </div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={60} required minLength={2} aria-label="Your name" className={field} />
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you think? (optional)" maxLength={600} rows={3} aria-label="Your review" className={`${field} h-auto py-2`} />
          {err && <p role="alert" className="m-0 text-sm font-semibold">{err}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="inline-flex h-10 flex-1 items-center justify-center rounded-[12px] bg-ink px-4 text-sm font-bold text-card hover:opacity-90 disabled:opacity-50">{busy ? "Saving…" : "Post review"}</button>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center justify-center rounded-[12px] border border-line-strong bg-card px-4 text-sm font-semibold text-ink">Cancel</button>
          </div>
        </form>
      )}

      {list.reviews.length > 0 && (
        <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
          {list.reviews.map((r, i) => (
            <li key={`${r.name}-${r.createdAt}-${i}`} className="border-b border-line pb-3 last:border-b-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{r.name}</span>
                <Stars value={r.rating} size={12} />
              </div>
              {r.comment && <p className="m-0 mt-1 whitespace-pre-line text-sm">{r.comment}</p>}
              <div className="mt-1 text-xs text-muted">{dateOf(r.createdAt)}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
