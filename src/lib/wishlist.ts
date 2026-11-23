"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * A store's wishlist, kept on the visitor's device (no account needed). Each entry keeps what the
 * list needs to show (title, price, photo), so it opens instantly; prices are checked again in the bag.
 */

export type WishItem = { id: string; slug: string; title: string; price: number; photoUrl: string | null; canBuyNow: boolean };

const EVENT = "rz-wish";
const MAX = 60;
const key = (store: string) => `rz_wish_${store.replace(/[^a-z0-9.-]/gi, "")}`;

function read(store: string): WishItem[] {
  try {
    const raw = window.localStorage.getItem(key(store));
    const list = raw ? (JSON.parse(raw) as WishItem[]) : [];
    return Array.isArray(list) ? list.filter((i) => i && typeof i.id === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function write(store: string, items: WishItem[]) {
  try {
    window.localStorage.setItem(key(store), JSON.stringify(items.slice(0, MAX)));
  } catch {
    /* private browsing or storage full: the heart just won't stick */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: store }));
}

export function useWishlist(store: string | null) {
  const [items, setItems] = useState<WishItem[]>([]);

  useEffect(() => {
    if (!store) return;
    const sync = () => setItems(read(store));
    sync();
    const onEvent = (e: Event) => (e as CustomEvent).detail === store && sync();
    const onStorage = (e: StorageEvent) => e.key === key(store) && sync();
    window.addEventListener(EVENT, onEvent);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onEvent);
      window.removeEventListener("storage", onStorage);
    };
  }, [store]);

  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const toggle = useCallback(
    (item: WishItem) => {
      if (!store) return;
      const now = read(store);
      write(store, now.some((i) => i.id === item.id) ? now.filter((i) => i.id !== item.id) : [item, ...now]);
    },
    [store],
  );

  const remove = useCallback((id: string) => store && write(store, read(store).filter((i) => i.id !== id)), [store]);

  return { items, has, toggle, remove, count: items.length };
}
