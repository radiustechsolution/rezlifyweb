"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useFeature } from "@/lib/features-client";

/**
 * Phones only: while a new page is loading, a see-through layer with the animated logo
 * sits over the screen so people know their tap worked.
 *
 * Starts when someone taps a link, submits a search, or goes back.
 * Ends as soon as the new page's address is showing.
 * It waits a moment before appearing, so instant page changes don't flash.
 */

const SHOW_AFTER_MS = 150;
const GIVE_UP_AFTER_MS = 12_000; // never leave people stuck behind it

function isPhone() {
  return window.matchMedia("(max-width: 767px)").matches;
}

/** True if going to this URL means loading a different page on our own site. */
function isNewPage(url: URL) {
  if (url.origin !== window.location.origin) return false;
  if (url.pathname.startsWith("/api/")) return false;
  // Same page (or just a #section on it): nothing to load.
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

function Loader() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [visible, setVisible] = useState(false);
  const showTimer = useRef<number | null>(null);
  const giveUpTimer = useRef<number | null>(null);

  function clearTimers() {
    if (showTimer.current) window.clearTimeout(showTimer.current);
    if (giveUpTimer.current) window.clearTimeout(giveUpTimer.current);
    showTimer.current = giveUpTimer.current = null;
  }

  // The new page has arrived: hide.
  useEffect(() => {
    clearTimers();
    setVisible(false);
  }, [pathname, search]);

  useEffect(() => {
    function start() {
      if (!isPhone()) return;
      clearTimers();
      showTimer.current = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
      giveUpTimer.current = window.setTimeout(() => {
        clearTimers();
        setVisible(false);
      }, GIVE_UP_AFTER_MS);
    }

    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download") || a.dataset.noLoader !== undefined) return;
      const url = new URL(a.href, window.location.href);
      if (isNewPage(url)) start();
    }

    function onSubmit(e: SubmitEvent) {
      const form = e.target as HTMLFormElement | null;
      if (!form || (form.method || "get").toLowerCase() !== "get") return;
      const action = form.getAttribute("action");
      if (!action) return; // forms handled in place (filters, chat…) aren't page loads
      // Work out the address the search will open, so re-submitting the same search doesn't trigger it.
      const url = new URL(action, window.location.href);
      const params = new URLSearchParams();
      new FormData(form).forEach((value, key) => {
        if (typeof value === "string" && value !== "") params.append(key, value);
      });
      url.search = params.toString() ? `?${params.toString()}` : "";
      if (isNewPage(url)) start();
    }

    function onBack() {
      start();
    }

    // Capture phase: Next's links handle the click themselves, so we look first.
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("popstate", onBack);
      clearTimers();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-paper/40 backdrop-blur-[1.5px] animate-[nav-fade_0.2s_ease-out_both] md:hidden"
    >
      <span className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-card/95 shadow-[0_12px_32px_-12px_rgb(11_15_14/0.35)] ring-1 ring-line">
        <LogoMark className="h-11 w-11" title="Loading" loading />
      </span>
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function NavLoader() {
  // Hidden unless an admin turns on "Loading screen" in Settings. While off, nothing listens for taps.
  const on = useFeature("loadingScreen");
  if (!on) return null;
  // useSearchParams needs a Suspense boundary so pages can still be pre-rendered.
  return (
    <Suspense fallback={null}>
      <Loader />
    </Suspense>
  );
}
