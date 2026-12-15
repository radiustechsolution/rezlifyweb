"use client";

import { useEffect, useState } from "react";
import { fetchManagedReviews, hideReview, type ManagedList } from "@/lib/book-reviews";
import { smallButton } from "./BookFrame";
import { Stars } from "./Stars";

/** The author's view of the reviews on a shared book: each can be hidden from readers, or shown again. */
export function ReviewsManage({ bookId }: { bookId: number }) {
  const [list, setList] = useState<ManagedList | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    fetchManagedReviews(bookId).then((l) => live && setList(l)).catch(() => {});
    return () => {
      live = false;
    };
  }, [bookId]);

  async function toggle(id: number, hidden: boolean) {
    setBusy(id);
    setErr("");
    try {
      setList(await hideReview(bookId, id, hidden));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "That could not be changed.");
    } finally {
      setBusy(null);
    }
  }

  if (!list || list.reviews.length === 0) return null;

  return (
    <div className="mt-4 border-t border-line pt-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="m-0 text-[13px] font-extrabold">Reviews</h3>
        {list.average !== null && <span className="flex items-center gap-1.5 text-[13px]"><Stars value={list.average} /><span className="font-semibold">{list.average.toFixed(1)}</span><span className="text-muted">({list.count})</span></span>}
      </div>
      {err && <p role="alert" className="m-0 mt-1 text-[13px] font-semibold">{err}</p>}
      <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
        {list.reviews.map((r) => (
          <li key={r.id} className={`flex items-start justify-between gap-3 rounded-[10px] border border-line p-2.5 ${r.hidden ? "opacity-60" : ""}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px]"><span className="font-semibold">{r.name}</span><Stars value={r.rating} size={12} />{r.hidden && <span className="text-xs text-muted">Hidden</span>}</div>
              {r.comment && <p className="m-0 mt-1 whitespace-pre-line text-[13px]">{r.comment}</p>}
            </div>
            <button type="button" disabled={busy === r.id} onClick={() => void toggle(r.id, !r.hidden)} className={smallButton}>{r.hidden ? "Show" : "Hide"}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
