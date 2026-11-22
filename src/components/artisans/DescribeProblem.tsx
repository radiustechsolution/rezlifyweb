"use client";

import Link from "next/link";
import { useState } from "react";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { saveBookingDraft } from "@/lib/bookingDraft";

type Match = { slug: string; name: string; group: string; groupName: string; why: string | null };
type Result = { trades: Match[]; note: string | null; via: "ai" | "words" };

const EXAMPLES = ["My generator won't start", "I need a gown for my sister's wedding", "My kitchen sink is leaking", "AC not cooling"];

/**
 * "Describe your problem": the customer types what's wrong in their own words, and we suggest
 * the trades that can fix it. Picking one opens that trade's artisans, and the request they
 * typed (tidied up when AI is on) is waiting in the booking form.
 */
export function DescribeProblem({ onSearchInstead, examples = EXAMPLES }: { onSearchInstead: (word: string) => void; examples?: string[] }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function ask(value = text) {
    const t = value.trim();
    if (t.length < 4) {
      setError("Tell us a little more about what you need.");
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/artisans/match", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ text: t }),
      });
      const json = (await res.json().catch(() => ({}))) as { data?: Result; message?: string; errors?: Record<string, string[]> };
      if (!res.ok || !json.data) {
        setError(json.errors?.text?.[0] ?? (res.status === 429 ? "Too many tries. Wait a minute and try again." : json.message ?? "We couldn't check that right now."));
        return;
      }
      setResult(json.data);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function pick(slug: string) {
    // Their own words are the fallback when AI didn't write a tidier request.
    const note = result?.note ?? text.trim();
    if (note.length >= 10) saveBookingDraft({ trade: slug, note });
  }

  return (
    <div className="rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-brand-700" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4z" />
            <path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
          </svg>
        </span>
        <h2 className="text-[15px] font-extrabold sm:text-base">Still not sure who you need? Describe the problem</h2>
      </div>

      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        <label htmlFor="describe-problem" className="sr-only">
          Describe what you need done
        </label>
        <textarea
          id="describe-problem"
          rows={2}
          value={text}
          maxLength={600}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void ask();
            }
          }}
          placeholder={`e.g. ${examples[0]}`}
          className="w-full resize-none rounded-2xl border border-line-strong bg-paper px-4 py-3 text-[15px] leading-relaxed placeholder:text-subtle focus:border-ink/40 focus:outline-none"
        />
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-3 disabled:opacity-60"
          >
            {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
            {busy ? "Finding…" : "Find who can help"}
          </button>
          {!result && !text ? (
            <div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setText(ex);
                    void ask(ex);
                  }}
                  className="h-8 shrink-0 rounded-full border border-line bg-paper px-3 text-xs font-medium text-ink-3 hover:border-ink/25 hover:text-ink"
                >
                  {ex}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </form>

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger-600">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="mt-4 border-t border-line pt-4" aria-live="polite">
          {result.trades.length ? (
            <>
              <p className="text-sm font-semibold text-ink-3">{result.trades.length === 1 ? "This artisan can help:" : "These artisans can help:"}</p>
              <ul className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {result.trades.map((t) => (
                  <li key={t.slug}>
                    <Link
                      href={`/hire/${t.slug}`}
                      onClick={() => pick(t.slug)}
                      className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-paper px-3 py-2.5 transition-colors hover:border-ink/25 hover:bg-card"
                    >
                      <TradeIcon trade={t.slug} group={t.group} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-ink">{t.name}</span>
                        <span className="block truncate text-xs text-muted">{t.why ?? t.groupName}</span>
                      </span>
                      <span aria-hidden className="text-ink-3 transition-transform group-hover:translate-x-0.5">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {result.note ? (
                <div className="mt-3 rounded-2xl bg-sand px-3.5 py-3">
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-subtle">Your request, ready to send</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-3">{result.note}</p>
                  <p className="mt-1.5 text-xs text-muted">We&apos;ll fill this in when you book. You can change it there.</p>
                </div>
              ) : null}
            </>
          ) : (
            <div>
              <p className="text-sm font-semibold">We couldn&apos;t tell which artisan fits.</p>
              <p className="mt-0.5 text-sm text-muted">Add a little more detail, like what broke or what you want made, or pick from the list above.</p>
              <button type="button" onClick={() => onSearchInstead(text.trim().split(/\s+/).slice(-1)[0] ?? "")} className="mt-2 text-sm font-semibold underline underline-offset-4">
                Search the trades instead
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
