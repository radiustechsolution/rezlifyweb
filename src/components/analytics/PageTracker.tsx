"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** A random id kept in the visitor's own browser, shared by rezlify.com and studio.rezlify.com, so one person is counted once. No name, no address. */
function visitorId(): string | null {
  try {
    const found = document.cookie.match(/(?:^|; )rz_vid=([a-f0-9]{8,32})/);
    if (found) return found[1];
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const domain = location.hostname.endsWith("rezlify.com") ? "; Domain=.rezlify.com" : "";
    document.cookie = `rz_vid=${id}; Max-Age=31536000; Path=/${domain}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    return id;
  } catch {
    return null;
  }
}

/** Counts each page a person opens on rezlify.com and studio.rezlify.com. Websites on other addresses, and local and preview builds, are not counted. */
export function PageTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const host = window.location.hostname;
    const site = host === "studio.rezlify.com" ? "studio" : host === "rezlify.com" || host === "www.rezlify.com" ? "main" : null;
    if (!site) return;
    if (navigator.doNotTrack === "1" || (navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    const visitor = visitorId();
    if (!visitor) return;

    let first = false;
    try {
      first = !sessionStorage.getItem("rz_s");
      sessionStorage.setItem("rz_s", "1");
    } catch {
      first = false;
    }

    const blob = new Blob(
      [JSON.stringify({ host: site, path: window.location.pathname, visitor, referrer: first ? document.referrer : "", width: window.innerWidth })],
      { type: "application/json" },
    );
    if (!(navigator.sendBeacon && navigator.sendBeacon("/api/track", blob))) {
      fetch("/api/track", { method: "POST", body: blob, keepalive: true }).catch(() => {});
    }
  }, [pathname]);

  return null;
}
