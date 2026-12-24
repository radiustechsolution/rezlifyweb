"use client";

import { useState } from "react";
import type { MySite } from "@/lib/site-builder";
import { aiBuildSite, aiFinishSite } from "@/lib/site-ai-build";

const EXAMPLES = [
  "I run a bakery in Akure. Warm and elegant. I want to show my cakes, take orders and let people find me.",
  "A church in Ibadan. Calm and modern, with service times, messages, events and a prayer request form.",
  "I am a photographer in Lagos. Simple and dark, with my work, packages and a booking form.",
];

/** "Describe it, we build it": a whole draft website from a few sentences. Nothing is published. */
export function BuildWithAi({ designKeys, defaultTitle, onStarted }: { designKeys: string[]; defaultTitle: string; onStarted: (site: MySite, note?: string) => void }) {
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState(defaultTitle);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const busy = phase !== "";
  const ready = description.trim().length >= 20;

  async function build() {
    setError("");
    setPhase("Choosing a design and arranging your pages…");
    try {
      const built = await aiBuildSite(description.trim(), title.trim(), designKeys);
      let site = built.data;
      const notes = [`Built with the ${built.design} design.`, ...built.notes];
      // The website exists now; if a step fails, the owner keeps what there is.
      try {
        setPhase("Writing every page…");
        site = (await aiFinishSite("words", description.trim(), site.templateKey)).data;
        setPhase("Choosing your pictures…");
        const pictured = await aiFinishSite("pictures", description.trim(), site.templateKey);
        site = pictured.data;
        if (pictured.count > 0) notes.push("The pictures are free stock photos: put your own in where you can, especially in the gallery.");
      } catch (e) {
        notes.push(e instanceof Error ? e.message : "We couldn't finish the words and pictures.");
      }
      notes.push("Check everything, then publish when you are happy.");
      onStarted(site, notes.join(" "));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("");
    }
  }

  return (
    <div className="mt-5 rounded-[18px] border border-line bg-card p-4 sm:p-5">
      <p className="text-lg font-bold">Describe it, we build it</p>
      <p className="mt-0.5 text-[13px] text-muted">Say what you do, the feel you want and what visitors should be able to do. AI picks the design, colours, menu and pages. You check it all before it goes live.</p>
      <textarea
        className="mt-3 min-h-[104px] w-full rounded-[12px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] text-ink placeholder:text-subtle focus:border-ink/40 focus:outline-none"
        value={description}
        maxLength={800}
        disabled={busy}
        aria-label="Describe the website you want"
        placeholder={EXAMPLES[0]}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {["Bakery", "Church", "Photographer"].map((label, i) => (
          <button key={label} type="button" disabled={busy} onClick={() => setDescription(EXAMPLES[i])} className="h-8 rounded-full border border-line px-3 text-[13px] font-semibold text-muted hover:border-ink/40 hover:text-ink">
            {label} example
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          className="h-12 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] text-ink placeholder:text-subtle focus:border-ink/40 focus:outline-none sm:flex-1"
          value={title}
          maxLength={80}
          disabled={busy}
          aria-label="Name of your business"
          placeholder="Name of your business"
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="button" disabled={busy || !ready} onClick={() => void build()} className="inline-flex h-12 items-center justify-center rounded-[12px] bg-ink px-6 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
          {busy ? "Building…" : "Build my website"}
        </button>
      </div>
      {busy && (
        <div role="status" className="mt-3 flex items-center gap-3 text-sm font-semibold">
          <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-brand-500" aria-hidden="true" />
          {phase}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <p className="mt-4 border-t border-line pt-3 text-[13px] text-muted">Or pick a design yourself below.</p>
    </div>
  );
}
