"use client";

import { useEffect } from "react";
import { listenForInstall } from "@/lib/install";

/** Registers the service worker (offline page) and starts listening for the install prompt. */
export function ServiceWorker() {
  useEffect(() => {
    listenForInstall();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* not critical: the site works the same without it */
    });
  }, []);
  return null;
}
