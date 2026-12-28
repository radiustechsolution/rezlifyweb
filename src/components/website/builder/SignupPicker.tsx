"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchEvents, longDate, type OwnerEvent } from "@/lib/events";

/** Which of the owner's events or forms a part of the website shows. */
export function SignupPicker({ form, variant, content, busy, onSave }: { form: boolean; variant: string; content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const [mine, setMine] = useState<OwnerEvent[] | null>(null);
  const [error, setError] = useState("");
  const chosen = Array.isArray(content.slugs) ? content.slugs.filter((s): s is string => typeof s === "string") : [];
  const one = form || variant === "big";

  useEffect(() => {
    let live = true;
    fetchEvents()
      .then((all) => live && setMine(all.filter((e) => e.kind === (form ? "form" : "event"))))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : "Your list could not be opened."));
    return () => {
      live = false;
    };
  }, [form]);

  function pick(slug: string) {
    const next = one ? [slug] : chosen.includes(slug) ? chosen.filter((s) => s !== slug) : [...chosen, slug].slice(0, 12);
    void onSave({ ...content, slugs: next });
  }

  const noun = form ? "form" : "event";
  const all = !form && content.source === "all";
  const source = (value: "all" | "chosen") => void onSave({ ...content, source: value });
  if (error) return <p role="alert" className="m-0 text-[13px] font-semibold text-red-600">{error}</p>;
  if (!mine) return <p className="m-0 text-[13px] text-muted">Loading your {noun}s…</p>;

  return (
    <div className="space-y-2">
      {!form && (
        <div className="space-y-2 pb-1">
          {([["all", "All my upcoming events", variant === "big" || variant === "countdown" ? "Always shows the next one." : "New ones appear and past ones drop off by themselves."], ["chosen", one ? "One I choose" : "Events I choose", "Pick below."]] as const).map(([value, title, about]) => (
            <label key={value} className={`flex cursor-pointer items-start gap-2.5 rounded-[10px] border p-3 text-[13px] ${(value === "all") === all ? "border-ink" : "border-line-strong"}`}>
              <input type="radio" className="mt-0.5 size-4" checked={(value === "all") === all} disabled={busy} onChange={() => source(value)} />
              <span>
                <span className="font-semibold">{title}</span>
                <span className="block text-muted">{about}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      {mine.length === 0 && <p className="m-0 text-[13px] text-muted">You have no {noun} yet.</p>}
      {!all && mine.map((e) => (
        <label key={e.id} className="flex cursor-pointer items-start gap-2.5 text-[13px]">
          <input type={one ? "radio" : "checkbox"} className="mt-0.5 size-4" checked={one ? chosen[0] === e.slug : chosen.includes(e.slug)} disabled={busy} onChange={() => pick(e.slug)} />
          <span>
            <span className="font-semibold">{e.title}</span>
            <span className="block text-muted">{e.status !== "open" ? "Not open: visitors won't see it" : e.startsAt ? longDate(e.startsAt) : "Open"}</span>
          </span>
        </label>
      ))}
      {!one && !all && mine.length > 1 && <p className="m-0 text-[12px] text-muted">They show in the order you tick them.</p>}
      <Link href="/account/events" target="_blank" className="inline-block text-[13px] font-semibold underline underline-offset-2">Create a new {noun}</Link>
    </div>
  );
}
