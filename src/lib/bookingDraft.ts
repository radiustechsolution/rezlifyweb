/**
 * What a customer described on Book an artisan, carried to the booking form so they
 * don't type it twice. Kept in this browser tab only.
 */
export type BookingDraft = { trade: string; note: string };

const KEY = "rz:booking-draft";

export function saveBookingDraft(draft: BookingDraft) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* private mode or storage full: nothing to carry */
  }
}

export function readBookingDraft(): BookingDraft | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<BookingDraft>;
    return typeof d.trade === "string" && typeof d.note === "string" ? { trade: d.trade, note: d.note } : null;
  } catch {
    return null;
  }
}

export function clearBookingDraft() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
