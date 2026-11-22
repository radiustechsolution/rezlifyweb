"use client";

import { useEffect, useState } from "react";
import { AuthError, signInWithGoogle } from "@/lib/session";
import { GoogleButton } from "./GoogleButton";

/**
 * Sign in without leaving the page: Continue with Google, or email on the sign-in page.
 * Used where a guest tries to do something (start or join a meeting) and should carry on afterwards.
 */
export function SignInPanel({ emailHref, onSignedIn }: { emailHref: string; onSignedIn: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function google(credential: string) {
    if (credential === "demo") {
      setError("Google sign-in isn't set up yet. Use email for now.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signInWithGoogle(credential);
      onSignedIn();
    } catch (e) {
      setError(e instanceof AuthError ? e.message : "Google sign-in failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div>
      <div className={busy ? "pointer-events-none opacity-60" : undefined}>
        <GoogleButton onSignedIn={(p) => void google(p.credential)} />
      </div>
      {busy ? <p className="mt-2 text-center text-sm text-muted">Signing you in…</p> : null}
      {error ? <p className="mt-2 text-center text-sm font-medium text-danger-600">{error}</p> : null}
      <div className="my-4 flex items-center gap-3 text-xs font-medium text-subtle">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <a href={emailHref} className="flex h-11 w-full items-center justify-center rounded-[10px] border border-line-strong text-sm font-semibold hover:bg-sand">
        Sign in or sign up with email
      </a>
    </div>
  );
}

/** The same, as a sheet over the page. */
export function SignInSheet({
  title = "Sign in to continue",
  text,
  emailHref,
  onClose,
  onSignedIn,
}: {
  title?: string;
  text?: string;
  emailHref: string;
  onClose: () => void;
  onSignedIn: () => void;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-t-[24px] bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {text ? <p className="mt-1 text-sm text-muted">{text}</p> : null}
        <div className="mt-5">
          <SignInPanel emailHref={emailHref} onSignedIn={onSignedIn} />
        </div>
      </div>
    </div>
  );
}
