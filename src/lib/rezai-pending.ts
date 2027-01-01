/**
 * What someone asked Rezlify AI for before they had signed in. Kept in the browser for an hour, so it is still
 * there after signing in, or after going to confirm a new email address.
 */
const KEY = "rzai_pending";
const HOUR = 60 * 60 * 1000;

export function savePending(text: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ text, at: Date.now() }));
  } catch {}
}

export function readPending(): string {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { text?: string; at?: number } | null;
    if (saved?.text && saved.at && Date.now() - saved.at < HOUR) return saved.text;
  } catch {}
  return "";
}

export function dropPending() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
