/** What the door phone knows and keeps. Field names are the API's own. */
export type DoorEvent = { title: string; slug: string; starts_at: string | null; venue: string | null };
export type DoorTicket = { h: string; n: string | null; t: string | null; in: string | null; g: string | null; x: boolean };
export type DoorScan = { code: string; at: string; ref: string };
export type DoorResult = { ref: string; code: string; result: "in" | "used" | "refunded" | "unknown"; name: string | null; ticket: string | null; at: string | null; gate: string | null };
export type DoorList = { event: DoorEvent; salt: string; now: string; tickets: DoorTicket[] };

/** The link was turned off, or the event is over. */
export class DoorClosed extends Error {}

async function ask<T>(path: string, token: string, wait: number, body?: unknown): Promise<T> {
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), wait);
  try {
    const res = await fetch(path, { method: body ? "POST" : "GET", headers: { "X-Door-Token": token, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: stop.signal, cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (res.status === 410) throw new DoorClosed(data?.message ?? "This door link no longer works.");
    if (!res.ok || !data) throw new Error(data?.message ?? "That did not send.");
    return data as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export const fetchDoorList = (token: string, since: string | null) => ask<DoorList>(`/api/door/list${since ? `?since=${encodeURIComponent(since)}` : ""}`, token, 30_000);
export const sendScans = (token: string, gate: string, scans: DoorScan[], wait: number) => ask<{ results: DoorResult[] }>("/api/door/scans", token, wait, { gate, scans }).then((r) => r.results);

function open(): Promise<IDBDatabase> {
  return new Promise((done, fail) => {
    const request = indexedDB.open("rz-door", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("kv");
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
}

async function store<T>(mode: IDBTransactionMode, work: (kv: IDBObjectStore) => IDBRequest): Promise<T | null> {
  try {
    const db = await open();
    return await new Promise<T | null>((done, fail) => {
      const tx = db.transaction("kv", mode);
      const request = work(tx.objectStore("kv"));
      tx.oncomplete = () => {
        db.close();
        done((request.result as T) ?? null);
      };
      tx.onerror = () => fail(tx.error);
    });
  } catch {
    // A private window may refuse storage: the scanner then works only while it stays open.
    return null;
  }
}

export const recall = <T>(key: string) => store<T>("readonly", (kv) => kv.get(key));
export const keep = (key: string, value: unknown) => store("readwrite", (kv) => kv.put(value, key));
export const forget = (key: string) => store("readwrite", (kv) => kv.delete(key));

export async function fingerprint(salt: string, code: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${code}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
