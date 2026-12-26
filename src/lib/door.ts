/** The door phone talks to the server for every ticket. Field names are the API's own. */
export type DoorEvent = { title: string; slug: string };
export type DoorStatus = { event: DoorEvent; in: number; total: number };
export type DoorScan = { code: string; at: string; ref: string; override?: boolean };
export type DoorResult = { ref: string; code: string; result: "in" | "used" | "refunded" | "unknown" | "not_live"; name: string | null; ticket: string | null; seat?: string | null; at: string | null; gate: string | null };

/** The link was turned off, or the event is over. */
export class DoorClosed extends Error {}

async function ask<T>(path: string, token: string, body?: unknown): Promise<T> {
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), 8000);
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

export const fetchDoorStatus = (token: string) => ask<DoorStatus>("/api/door/list", token);
export const sendScan = (token: string, gate: string, scan: DoorScan) => ask<{ results: DoorResult[] }>("/api/door/scans", token, { gate, scans: [scan] }).then((r) => r.results[0]);

export const undoScan = (token: string, ref: string) => ask<{ ok: boolean }>("/api/door/undo", token, { ref });

export const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
