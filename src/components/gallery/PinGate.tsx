"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** The screen a visitor sees when a gallery is behind a PIN. A right PIN reloads the page with the pictures in it. */
export function PinGate({ token, siteTitle }: { token: string; siteTitle: string }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [reloading, startReload] = useTransition();
  const busy = sending || reloading;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!/^\d{4,6}$/.test(pin)) {
      setError("Enter the 4 to 6 digit PIN you were given.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/galleries/${token}/unlock`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message ?? "That PIN did not work.");
        return;
      }
      startReload(() => router.refresh());
    } catch {
      setError("No internet connection. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-6 text-ink">
      <form onSubmit={submit} className="w-full max-w-sm text-center">
        {siteTitle && <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">{siteTitle}</p>}
        <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.02em]">Private gallery</h1>
        <p className="mt-2 text-sm text-muted">Enter the PIN you were given to see the pictures.</p>

        <label htmlFor="gallery-pin" className="sr-only">PIN</label>
        <input
          id="gallery-pin"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          maxLength={6}
          aria-invalid={!!error}
          aria-describedby={error ? "gallery-pin-error" : undefined}
          className="mt-6 h-14 w-full rounded-[12px] border border-line-strong bg-card text-center text-[24px] font-bold tracking-[0.4em] outline-none focus:border-ink"
        />
        {error && <p id="gallery-pin-error" role="alert" className="mt-2 text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={busy || pin.length < 4} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-ink text-[15px] font-bold text-white hover:bg-ink-3 disabled:opacity-50">
          {busy ? "Opening…" : "Open gallery"}
        </button>
      </form>
    </main>
  );
}
