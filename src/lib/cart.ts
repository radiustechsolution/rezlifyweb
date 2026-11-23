"use client";

import { useCallback, useEffect, useState } from "react";
import type { CartLine } from "@/lib/orders";

/**
 * A store's cart, kept in a cookie for every rezlify.com address, so the store's webpage
 * (name.rezlify.com) fills it and checkout on www.rezlify.com can empty it after ordering.
 * One cart per store: rz_cart_{name}. Only ids and quantities; prices are always checked again.
 */

const MAX_LINES = 20;
const MAX_QTY = 20;
const EVENT = "rz-cart";

const cookieName = (store: string) => `rz_cart_${store.replace(/[^a-z0-9-]/gi, "")}`;

function domainPart(): string {
  if (typeof location === "undefined") return "";
  const host = location.hostname;
  return host === "rezlify.com" || host.endsWith(".rezlify.com") ? "; Domain=.rezlify.com" : "";
}

export function readCart(store: string): CartLine[] {
  if (typeof document === "undefined") return [];
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${cookieName(store)}=`))?.split("=")[1];
  if (!raw) return [];
  return decodeURIComponent(raw)
    .split(",")
    .map((p) => p.split(":"))
    .filter(([id]) => /^[0-9A-Za-z]{26}$/.test(id ?? ""))
    .map(([id, q]) => ({ id, quantity: Math.min(MAX_QTY, Math.max(1, Number(q) || 1)) }))
    .slice(0, MAX_LINES);
}

export function writeCart(store: string, lines: CartLine[]): void {
  const clean = lines.filter((l) => l.quantity > 0).slice(0, MAX_LINES);
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  const value = encodeURIComponent(clean.map((l) => `${l.id}:${Math.min(MAX_QTY, l.quantity)}`).join(","));
  document.cookie = clean.length
    ? `${cookieName(store)}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}${domainPart()}`
    : `${cookieName(store)}=; Path=/; Max-Age=0; SameSite=Lax${secure}${domainPart()}`;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: store }));
}

export const clearCart = (store: string) => writeCart(store, []);

/** The cart of one store, kept in step across tabs and components. */
export function useCart(store: string | null) {
  const [lines, setLines] = useState<CartLine[]>([]);

  useEffect(() => {
    if (!store) return;
    const sync = () => setLines(readCart(store));
    sync();
    const onEvent = (e: Event) => (e as CustomEvent).detail === store && sync();
    window.addEventListener(EVENT, onEvent);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener(EVENT, onEvent);
      window.removeEventListener("focus", sync);
    };
  }, [store]);

  const set = useCallback((next: CartLine[]) => store && writeCart(store, next), [store]);

  const add = useCallback(
    (id: string, quantity = 1) => {
      if (!store) return;
      const now = readCart(store);
      const found = now.find((l) => l.id === id);
      writeCart(store, found ? now.map((l) => (l.id === id ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l)) : [...now, { id, quantity }]);
    },
    [store],
  );

  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return { lines, set, add, count, full: lines.length >= MAX_LINES };
}
