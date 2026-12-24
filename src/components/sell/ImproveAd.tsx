"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cleanSpecs } from "@/lib/mock/category-fields";
import type { SellForm } from "./types";
import { offerTopUp } from "@/lib/ai-top-up";

type Better = { title: string; description: string };

/**
 * "Improve my ad": the AI tidies the title and description using only what the seller wrote.
 * The seller sees the new version first and chooses to use it or keep their own.
 */
export function ImproveAd({ form, onUse }: { form: SellForm; onUse: (better: Better) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [better, setBetter] = useState<Better | null>(null);
  const router = useRouter();
  const ready = (form.title + form.description).trim().length >= 10;

  async function run() {
    setBusy(true);
    setError("");
    setBetter(null);
    try {
      const res = await fetch("/api/listings/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          category: form.category,
          title: form.title,
          description: form.description,
          condition: form.condition,
          specs: cleanSpecs(form.category, form.specs),
        }),
      });
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { data?: Better; message?: string; errors?: Record<string, string[]> };
      if (!res.ok) offerTopUp(body);
      if (!res.ok || !body.data) {
        setError(body.errors ? Object.values(body.errors)[0]?.[0] ?? "" : body.message ?? "We couldn't improve your ad right now.");
        return;
      }
      setBetter(body.data);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold">Improve my ad</p>
          <p className="text-xs text-muted">We&apos;ll tidy your title and description. Nothing new is added; you choose whether to use it.</p>
        </div>
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy || !ready}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-3 disabled:opacity-50"
        >
          {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
          {busy ? "Improving…" : better ? "Try again" : "Improve"}
        </button>
      </div>

      {!ready && !better ? <p className="mt-2 text-xs text-subtle">Write a title and a few words first.</p> : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger-600">
          {error}
        </p>
      ) : null}

      {better ? (
        <div className="mt-4 rounded-xl border border-line bg-card p-4">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Suggested</p>
          <p className="mt-2 text-[15px] font-bold leading-snug">{better.title}</p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-3">{better.description}</p>
          <p className="mt-3 text-xs text-muted">Check it says only true things about your item.</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                onUse(better);
                setBetter(null);
              }}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3"
            >
              Use this
            </button>
            <button
              type="button"
              onClick={() => setBetter(null)}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-[10px] border border-line-strong bg-card text-sm font-semibold hover:bg-paper"
            >
              Keep mine
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
