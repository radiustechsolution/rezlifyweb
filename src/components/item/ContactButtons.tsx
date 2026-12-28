"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startCall } from "@/lib/calls";
import { fetchInbox, startConversation } from "@/lib/chat";
import { useSessionStatus } from "@/lib/session";

const button = "inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-[10px] border border-line-strong bg-card px-3 text-sm font-semibold hover:border-ink/40 disabled:opacity-60";

/** Vehicles and parts: call in the app, or see the number the seller chose to show. */
export function ContactButtons({ listingId, title, seller, hasPhone }: { listingId: string; title: string; seller: { id: string; name: string; avatarUrl?: string | null; isVerified: boolean }; hasPhone: boolean }) {
  const router = useRouter();
  const session = useSessionStatus();
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const signIn = () => router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);

  async function call() {
    if (session === "guest") return signIn();
    setBusy(true);
    setError("");
    try {
      // A call happens inside a chat, so the seller knows which ad it is about.
      // Use the chat they already have about it, so calling again doesn't send the greeting twice.
      const existing = await fetchInbox("buying").then((r) => r.conversations.find((c) => c.listing?.id === listingId)).catch(() => undefined);
      const chat = existing ?? (await startConversation(listingId, "Hello, I'd like to talk about this ad."));
      router.push(`/messages/${chat.id}`);
      void startCall(chat.id, { id: seller.id, name: seller.name, avatarUrl: seller.avatarUrl ?? null, isVerified: seller.isVerified }, title);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't start the call.");
      setBusy(false);
    }
  }

  async function show() {
    if (session === "guest") return signIn();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/listings/${listingId}/phone`, { headers: { Accept: "application/json" } }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (res?.ok) setPhone(body.data.phone);
    else setError(body?.message ?? "We couldn't get the number.");
    setBusy(false);
  }

  return (
    <div>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => void call()} className={button}>
          Call in app
        </button>
        {hasPhone &&
          (phone ? (
            <a href={`tel:${phone}`} className={button}>
              {phone.replace("+234", "0")}
            </a>
          ) : (
            <button type="button" disabled={busy} onClick={() => void show()} className={button}>
              Show number
            </button>
          ))}
      </div>
      {error ? <p className="mt-2 text-xs font-semibold text-danger-600">{error}</p> : null}
    </div>
  );
}
