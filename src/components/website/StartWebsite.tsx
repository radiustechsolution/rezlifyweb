"use client";

import { useState } from "react";
import { startSite, SiteError, TEMPLATE_CATEGORIES, TEMPLATES, type MySite } from "@/lib/site-builder";
import { cn } from "@/lib/utils";

const field = "h-11 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";

/** Choosing a design, light or dark, a name and an address. The owner can change all of it later. */
export function StartWebsite({ defaultTitle, onStarted }: { defaultTitle: string; onStarted: (site: MySite) => void }) {
  const [category, setCategory] = useState(TEMPLATE_CATEGORIES[0]);
  const [templateKey, setTemplateKey] = useState(TEMPLATES[0].key);
  const [mode, setMode] = useState<"light" | "dark">(TEMPLATES[0].mode);
  const [title, setTitle] = useState(defaultTitle);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const templates = TEMPLATES.filter((t) => t.category === category);

  function pickCategory(next: string) {
    setCategory(next);
    const first = TEMPLATES.find((t) => t.category === next);
    if (first) pick(first.key, first.mode);
  }

  function pick(key: string, defaultMode: "light" | "dark") {
    setTemplateKey(key);
    setMode(defaultMode);
  }

  async function start() {
    setBusy(true);
    setError("");
    setErrors({});
    try {
      const site = await startSite({ template_key: templateKey, mode, title: title.trim(), ...(address.trim() ? { name: address.trim().toLowerCase() } : {}) });
      onStarted(site);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      if (e instanceof SiteError) setErrors(e.errors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Make your website</h1>
      <p className="mt-1 max-w-xl text-sm text-muted">
        Pick a design to start from. You can change its colours, photos, words and the look of each part afterwards, and hide anything you don&apos;t need.
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Kinds of website">
        {TEMPLATE_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === category}
            onClick={() => pickCategory(c)}
            className={cn("h-10 rounded-full border px-4 text-sm font-semibold", c === category ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink hover:border-ink/40")}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => {
          const chosen = t.key === templateKey;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => pick(t.key, t.mode)}
              aria-pressed={chosen}
              className={cn("rounded-[16px] border-2 bg-card p-4 text-left transition", chosen ? "border-ink" : "border-line hover:border-line-strong")}
            >
              <span className="flex h-24 items-end rounded-[12px] p-3" style={{ background: t.mode === "dark" ? "#10141F" : "#F6F2EC" }}>
                <span className="h-3 w-16 rounded-full" style={{ background: t.accent }} />
              </span>
              <span className="mt-3 block text-base font-bold">{t.name}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-muted">{t.blurb}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 rounded-[16px] border border-line bg-card p-4 sm:grid-cols-2 sm:p-5">
        <label className="block">
          <span className="text-sm font-semibold">Name of your business</span>
          <input className={cn(field, "mt-1.5")} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
          {errors.title && <span className="mt-1 block text-[13px] text-red-600">{errors.title[0]}</span>}
        </label>

        <label className="block">
          <span className="text-sm font-semibold">Website address</span>
          <span className="mt-1.5 flex items-center gap-2">
            <input
              className={field}
              value={address}
              maxLength={30}
              placeholder="gracechapel"
              autoCapitalize="none"
              onChange={(e) => setAddress(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            />
            <span className="shrink-0 text-sm text-muted">.rezlify.com</span>
          </span>
          {errors.name ? <span className="mt-1 block text-[13px] text-red-600">{errors.name[0]}</span> : <span className="mt-1 block text-[13px] text-subtle">Letters, numbers and dashes. You can choose later, but you need one to publish.</span>}
        </label>

        <div className="sm:col-span-2">
          <span className="text-sm font-semibold">Light or dark</span>
          <div className="mt-1.5 inline-flex rounded-[12px] border border-line-strong p-1">
            {(["light", "dark"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={cn("h-9 rounded-[9px] px-5 text-sm font-semibold capitalize", mode === m ? "bg-ink text-white" : "text-muted hover:text-ink")}>
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && !Object.keys(errors).length && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button type="button" disabled={busy || title.trim().length < 2} onClick={start} className="mt-5 inline-flex h-12 items-center rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        {busy ? "Starting…" : "Start my website"}
      </button>
    </div>
  );
}
