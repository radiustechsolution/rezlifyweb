"use client";

import { INTERESTS_COOKIE } from "@/lib/interests-shared";

/**
 * What this visitor seems to want, learned from what they do on this phone or computer:
 *   searching "iphone 13"        strong signal (3 points)
 *   searching or opening a category  medium (2)
 *   opening an ad                light (1 for its category)
 * Older activity counts less (halves every 2 weeks), so tastes can change.
 *
 * The raw history stays in this browser only. A short summary (top 5 searches and
 * top 5 categories) goes in a cookie so the home page can be built for them straight away.
 */

const STORE_KEY = "rz_interests";
const MAX_EVENTS = 80;
const HALF_LIFE_DAYS = 14;
const COOKIE_DAYS = 90;

type Event = { k: string; w: number; t: number }; // k = "q:iphone 13" | "c:phones"

function load(): Event[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function top(events: Event[], prefix: string, n: number): string[] {
  const now = Date.now();
  const scores = new Map<string, number>();
  for (const e of events) {
    if (!e.k.startsWith(prefix)) continue;
    const ageDays = (now - e.t) / 86_400_000;
    const score = e.w * Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
    scores.set(e.k.slice(prefix.length), (scores.get(e.k.slice(prefix.length)) ?? 0) + score);
  }
  return [...scores.entries()]
    .filter(([, s]) => s >= 0.5) // long-forgotten interests drop off
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

function save(events: Event[]) {
  const kept = events.slice(-MAX_EVENTS);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(kept));
  } catch {
    /* private mode or full: just skip */
  }
  const summary = { t: top(kept, "q:", 5), c: top(kept, "c:", 5) };
  const value = summary.t.length || summary.c.length ? encodeURIComponent(JSON.stringify(summary)) : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${INTERESTS_COOKIE}=${value}; Path=/; Max-Age=${value ? COOKIE_DAYS * 86_400 : 0}; SameSite=Lax${secure}`;
}

function normalise(term: string): string {
  return term.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60);
}

export function recordInterest(kind: "search" | "category" | "view", value: string | undefined | null) {
  if (typeof window === "undefined" || !value) return;
  const key = kind === "search" ? `q:${normalise(value)}` : `c:${value}`;
  if (key.length < 4) return; // ignore one-letter searches

  const weight = kind === "search" ? 3 : kind === "category" ? 2 : 1;
  const events = load();

  // The same thing twice within 10 minutes (refreshing, going back) counts once.
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].k === key) {
      if (Date.now() - events[i].t < 10 * 60_000) return;
      break;
    }
  }

  events.push({ k: key, w: weight, t: Date.now() });
  save(events);
}

/** "Clear my history": forget everything learned on this device. */
export function clearInterests() {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    /* ignore */
  }
  document.cookie = `${INTERESTS_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
