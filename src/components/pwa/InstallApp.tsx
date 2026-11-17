"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { promptInstall, useInstallMode } from "@/lib/install";
import { site } from "@/lib/site";

const DISMISS_KEY = "rz_install_dismissed";
const DISMISS_DAYS = 14;

function AppIcon({ className = "h-11 w-11" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/icons/icon-192.png" alt="" className={`${className} shrink-0 rounded-xl`} />;
}

function ShareGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="inline h-5 w-5 align-[-4px] text-[#0a84ff]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Share">
      <path d="M12 3.5v11M7.5 8 12 3.5 16.5 8" />
      <path d="M6 11.5H5.5A1.5 1.5 0 0 0 4 13v6a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-6a1.5 1.5 0 0 0-1.5-1.5H18" />
    </svg>
  );
}

function AddGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="inline h-5 w-5 align-[-4px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-label="Add">
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8.5v7M8.5 12h7" />
    </svg>
  );
}

/** iPhone has no install button, so this shows the two taps needed in Safari. */
function IosSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[20px] bg-card p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-[var(--shadow-lift)] animate-fade-up sm:rounded-[20px] sm:pb-5"
      >
        <div className="flex items-center gap-3">
          <AppIcon />
          <div>
            <h2 id="ios-install-title" className="text-lg font-extrabold">
              Add {site.name} to your Home Screen
            </h2>
            <p className="text-sm text-muted">Opens full screen, like an app.</p>
          </div>
        </div>

        <ol className="mt-5 space-y-3 text-[15px]">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">1</span>
            <span>
              In Safari, tap <ShareGlyph /> <span className="font-semibold">Share</span> at the bottom of the screen (or the top on iPad).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">2</span>
            <span>
              Scroll down and tap <AddGlyph /> <span className="font-semibold">Add to Home Screen</span>, then <span className="font-semibold">Add</span>.
            </span>
          </li>
        </ol>
        <p className="mt-3 text-xs text-muted">Using Chrome on iPhone? Tap the Share button in the address bar instead.</p>

        <button type="button" onClick={onClose} className="mt-5 h-12 w-full rounded-[10px] bg-ink text-[15px] font-semibold text-white">
          Got it
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Runs the right install flow for this phone. */
function useInstallAction() {
  const mode = useInstallMode();
  const [iosOpen, setIosOpen] = useState(false);

  async function install() {
    if (mode === "prompt") await promptInstall();
    else if (mode === "ios") setIosOpen(true);
  }

  const sheet = <IosSheet open={iosOpen} onClose={() => setIosOpen(false)} />;
  const canInstall = mode === "prompt" || mode === "ios";
  return { mode, canInstall, install, sheet };
}

// Remembers "Not now" for two weeks, per browser.
const dismissListeners = new Set<() => void>();
function readDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}
function useDismissed() {
  return useSyncExternalStore(
    (l) => {
      dismissListeners.add(l);
      return () => dismissListeners.delete(l);
    },
    readDismissed,
    () => true, // hidden until we know, so it never flashes
  );
}
function dismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
  dismissListeners.forEach((l) => l());
}

/** A small card on the home page (phones only) inviting people to install. */
export function InstallBanner() {
  const { canInstall, install, sheet } = useInstallAction();
  const dismissed = useDismissed();

  if (!canInstall || dismissed) return null;

  return (
    <div className="container-x pt-4 md:hidden">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 pr-2">
        <AppIcon />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-tight">Get the {site.name} app</p>
          <p className="text-xs leading-snug text-muted">Free, quick to open, no app store needed.</p>
        </div>
        <button type="button" onClick={() => void install()} className="h-9 shrink-0 rounded-[10px] bg-ink px-3.5 text-sm font-semibold text-white">
          Install
        </button>
        <button type="button" onClick={dismiss} aria-label="Not now" className="flex h-9 w-8 shrink-0 items-center justify-center text-subtle">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      {sheet}
    </div>
  );
}

/** A row for the Account tab. Always available (until installed), even after "Not now". */
export function InstallRow() {
  const { canInstall, install, sheet } = useInstallAction();
  if (!canInstall) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => void install()}
        className="flex w-full items-center gap-3.5 rounded-2xl border border-line bg-card px-4 py-3 text-left transition-colors active:bg-sand sm:hover:bg-paper"
      >
        <AppIcon className="h-9 w-9" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Install the {site.name} app</span>
          <span className="block text-xs text-muted">Add it to your home screen</span>
        </span>
        <span className="rounded-[10px] bg-ink px-3 py-1.5 text-sm font-semibold text-white">Install</span>
      </button>
      {sheet}
    </>
  );
}
