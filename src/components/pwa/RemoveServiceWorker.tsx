"use client";

import { useEffect } from "react";

/**
 * The installable-app feature was removed. Phones that visited while it was on still have
 * its service worker registered; this removes it and its saved offline page.
 * Safe to delete this file (and public/sw.js) a few months from now.
 */
export function RemoveServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.filter((r) => !r.scope.endsWith("/door")).map((r) => r.unregister())))
      .catch(() => {});
    if ("caches" in window) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rezlify-")).map((k) => caches.delete(k))))
        .catch(() => {});
    }
  }, []);
  return null;
}
