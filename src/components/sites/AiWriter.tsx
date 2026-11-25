"use client";

import { useState } from "react";
import { SiteError, WRITE_PARTS, writeSite, type SiteContent, type SiteDraftWords, type WriteAnswers, type WritePart, type WriteTone } from "@/lib/sites";
import { cn } from "@/lib/utils";
import { serviceList } from "@/components/svc/pages";

type Trade = { slug: string; name: string };

/**
 * "Write my website with AI" (templates): drafts the headline, services, steps, questions and the
 * rest from the business's details and three quick answers. The owner sees everything first and
 * ticks what to use. Parts they've already written start unticked, so their words are never
 * replaced unless they choose to.
 */

const label = "mb-1.5 block text-sm font-semibold";
const field = "w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";
const solid = "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink/90 disabled:opacity-50";
const outline = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/30 disabled:opacity-50";

const NAMES: Record<WritePart, string> = {
  headline: "Headline",
  intro: "Line under the headline",
  about: "About us",
  badges: "Trust points",
  offerings: "Services",
  details: "Each service's own page",
  steps: "How it works",
  faq: "Questions",
  cta: "Closing band",
  seo: "Google search text",
};

const TONES: { key: WriteTone; title: string; text: string }[] = [
  { key: "friendly", title: "Friendly", text: "Warm and simple" },
  { key: "professional", title: "Professional", text: "Calm and polished" },
  { key: "bold", title: "Bold", text: "Short and punchy" },
];

/** Whether the owner already has their own words for a part. */
function hasOwn(draft: SiteContent, part: WritePart): boolean {
  switch (part) {
    case "headline":
      return !!draft.headline?.trim();
    case "intro":
      return typeof draft.texts?.["hero/intro"] === "string";
    case "about":
      return !!draft.about?.trim();
    case "badges":
      return (draft.badges ?? []).some((b) => !!b?.trim());
    case "offerings":
      return draft.offerings.length > 0;
    case "details":
      return Object.keys(draft.texts ?? {}).some((k) => /^service\/.+\/body$/.test(k));
    case "steps":
      return (draft.steps ?? []).length > 0;
    case "faq":
      return draft.faq.length > 0;
    case "cta":
      return !!draft.cta?.title;
    case "seo":
      return !!(draft.seo?.title || draft.seo?.description);
  }
}

/** The page changes for the ticked parts. Prices already set on a service with the same name are kept. */
export function wordsPatch(draft: SiteContent, words: SiteDraftWords, parts: WritePart[], trades: Trade[] = []): Partial<SiteContent> {
  const patch: Partial<SiteContent> = {};
  const on = (p: WritePart) => parts.includes(p) && words[p] !== undefined;
  if (on("headline")) patch.headline = words.headline!;
  if (on("intro")) patch.texts = { ...(draft.texts ?? {}), "hero/intro": words.intro! };
  if (on("about")) patch.about = words.about!;
  if (on("badges")) patch.badges = words.badges!;
  if (on("offerings")) {
    const priced = new Map(draft.offerings.map((o) => [o.title.trim().toLowerCase(), o]));
    patch.offerings = words.offerings!.map((o) => {
      const old = priced.get(o.title.trim().toLowerCase());
      return { title: o.title, description: o.description, price: old?.price ?? null, from: old?.from ?? false };
    });
  }
  if (on("details")) {
    // Each text goes to its service's page: matched by name, else by order when the lists line up.
    const list = serviceList({ offerings: patch.offerings ?? draft.offerings, picks: draft.picks }, trades);
    const byTitle = new Map(list.map((o) => [o.title.trim().toLowerCase(), o.key]));
    const texts = { ...(patch.texts ?? draft.texts ?? {}) };
    words.details!.forEach((d, i) => {
      const key = byTitle.get(d.title.trim().toLowerCase()) ?? (list.length === words.details!.length ? list[i]?.key : undefined);
      if (key) texts[`service/${key}/body`] = d.text;
    });
    patch.texts = texts;
  }
  if (on("steps")) patch.steps = words.steps!;
  if (on("faq")) patch.faq = words.faq!;
  if (on("cta")) patch.cta = { title: words.cta!.title, text: words.cta!.text, button: draft.cta?.button ?? "whatsapp" };
  if (on("seo")) patch.seo = { title: words.seo!.title ?? draft.seo?.title ?? null, description: words.seo!.description ?? draft.seo?.description ?? null };
  return patch;
}

function message(e: unknown): string {
  if (e instanceof SiteError) {
    if (e.status === 429) return "You've used Write with AI a lot for now. Please try again later, or edit the words on the page yourself.";
    if (e.status === 504 || e.status === 0) return "This took too long or the connection dropped. Please try again.";
    return e.message;
  }
  return "Something went wrong. Please try again.";
}

/** trades: the trades on their business page (their services, until they write their own list). */
export function AiWriter({ draft, trades = [], onApply }: { draft: SiteContent; trades?: Trade[]; onApply: (patch: Partial<SiteContent>) => void }) {
  const services = serviceList(draft, trades).map((o) => o.title);
  const empty = !draft.headline?.trim() && !draft.offerings.length && !draft.faq.length;
  const [stage, setStage] = useState<"closed" | "ask" | "review">("closed");
  const [answers, setAnswers] = useState<WriteAnswers>({ tone: "friendly" });
  const [words, setWords] = useState<SiteDraftWords>({});
  const [ticked, setTicked] = useState<WritePart[]>([]);
  const [busy, setBusy] = useState<WritePart | "all" | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function writeAll() {
    setBusy("all");
    setError("");
    try {
      const res = await writeSite(answers, undefined, services);
      setWords(res.data);
      // Parts they already wrote stay theirs unless they tick them.
      setTicked(WRITE_PARTS.filter((p) => res.data[p] !== undefined && !hasOwn(draft, p)));
      setStage("review");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(null);
    }
  }

  async function again(part: WritePart) {
    setBusy(part);
    setError("");
    try {
      // A new service page text follows the services in this draft, if they're being replaced too.
      const titles = part === "details" && ticked.includes("offerings") && words.offerings ? words.offerings.map((o) => o.title) : services;
      const res = await writeSite(answers, [part], titles);
      if (res.data[part] !== undefined) {
        setWords((w) => ({ ...w, [part]: res.data[part] }));
        setTicked((t) => (t.includes(part) ? t : [...t, part]));
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(null);
    }
  }

  function use() {
    onApply(wordsPatch(draft, words, ticked, trades));
    setDone(`Added ${ticked.length} part${ticked.length === 1 ? "" : "s"} to your page. Click any words on the page to change them.`);
    setStage("closed");
  }

  if (stage === "closed") {
    return (
      <div className={cn("rounded-2xl border p-4", empty ? "border-ink/20 bg-sand" : "border-line")}>
        <p className="flex items-center gap-2 font-semibold">
          <Sparkle /> Write my website with AI
        </p>
        <p className="mt-1 text-sm text-muted">
          We draft your headline, services, steps and questions from your business details. You see it all first and choose what to use.
        </p>
        {done ? <p className="mt-2 text-sm font-semibold text-brand-700">{done}</p> : null}
        <button type="button" onClick={() => setStage("ask")} className={cn(empty ? solid : outline, "mt-3")}>
          {done ? "Write again" : empty ? "Write my website" : "Write with AI"}
        </button>
      </div>
    );
  }

  if (stage === "ask") {
    return (
      <div className="rounded-2xl border border-ink/20 p-4">
        <p className="flex items-center gap-2 font-semibold">
          <Sparkle /> A few quick questions
        </p>
        <p className="mt-1 text-sm text-muted">Optional, but they make your words sound like you. We never make up facts like years or prices.</p>

        <label className="mt-4 block">
          <span className={label}>What makes you different?</span>
          <textarea
            rows={3}
            maxLength={300}
            value={answers.different ?? ""}
            onChange={(e) => setAnswers({ ...answers, different: e.target.value })}
            placeholder="e.g. Same-day service, we bring our own tools, 10 years fixing generators"
            className={cn(field, "py-2.5")}
          />
        </label>

        <label className="mt-3 block">
          <span className={label}>Who are your customers?</span>
          <input
            maxLength={200}
            value={answers.customers ?? ""}
            onChange={(e) => setAnswers({ ...answers, customers: e.target.value })}
            placeholder="e.g. Families and offices in Ikeja and Maryland"
            className={cn(field, "h-11")}
          />
        </label>

        <span className={cn(label, "mt-3")}>How should it sound?</span>
        <div className="grid grid-cols-3 gap-2">
          {TONES.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setAnswers({ ...answers, tone: t.key })}
              className={cn("rounded-xl border px-2.5 py-2 text-left", answers.tone === t.key ? "border-ink bg-sand" : "border-line hover:border-ink/30")}
            >
              <span className="block text-sm font-bold">{t.title}</span>
              <span className="block text-[11px] text-muted">{t.text}</span>
            </button>
          ))}
        </div>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        {busy === "all" ? <p className="mt-3 text-sm text-muted">Writing your website… this usually takes 20 to 40 seconds.</p> : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={writeAll} disabled={busy !== null} className={solid}>
            {busy === "all" ? <Spinner /> : <Sparkle />} {busy === "all" ? "Writing…" : "Write it"}
          </button>
          <button type="button" onClick={() => setStage(Object.keys(words).length ? "review" : "closed")} disabled={busy !== null} className={outline}>
            {Object.keys(words).length ? "Back to the draft" : "Cancel"}
          </button>
        </div>
      </div>
    );
  }

  const parts = WRITE_PARTS.filter((p) => words[p] !== undefined);
  return (
    <div className="rounded-2xl border border-ink/20 p-4">
      <p className="flex items-center gap-2 font-semibold">
        <Sparkle /> Your draft
      </p>
      <p className="mt-1 text-sm text-muted">Tick what to use. Parts you&apos;ve already written start unticked, so your words stay unless you choose.</p>

      <div className="mt-3 grid gap-2">
        {parts.map((p) => {
          const on = ticked.includes(p);
          const own = hasOwn(draft, p);
          return (
            <div key={p} className={cn("rounded-xl border p-3", on ? "border-ink/40 bg-card" : "border-line bg-sand/40")}>
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => setTicked((t) => (on ? t.filter((x) => x !== p) : [...t, p]))}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-ink,#111)]"
                  aria-label={`Use ${NAMES[p]}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{NAMES[p]}</span>
                    <button type="button" onClick={() => again(p)} disabled={busy !== null} className="shrink-0 text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50">
                      {busy === p ? "Writing…" : "Try again"}
                    </button>
                  </div>
                  {own ? <p className="text-[11px] text-muted">{on ? "Will replace what you wrote." : "You've written your own. Tick to replace it."}</p> : null}
                  <div className={cn("mt-1.5 text-sm", busy === p && "opacity-40")}>
                    <Preview part={p} words={words} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={use} disabled={busy !== null || !ticked.length} className={solid}>
          Use {ticked.length ? `${ticked.length} part${ticked.length === 1 ? "" : "s"}` : "selected"}
        </button>
        <button type="button" onClick={() => setStage("ask")} disabled={busy !== null} className={outline}>
          Change answers
        </button>
        <button type="button" onClick={() => setStage("closed")} disabled={busy !== null} className="h-10 px-2 text-sm font-semibold text-muted hover:text-ink">
          Close
        </button>
      </div>
    </div>
  );
}

function Preview({ part, words }: { part: WritePart; words: SiteDraftWords }) {
  switch (part) {
    case "headline":
      return <p className="text-base font-bold leading-snug">{words.headline}</p>;
    case "intro":
      return <p className="text-muted">{words.intro}</p>;
    case "about":
      return <p className="whitespace-pre-line text-muted">{words.about}</p>;
    case "badges":
      return (
        <div className="flex flex-wrap gap-1.5">
          {words.badges?.map((b, i) => (
            <span key={i} className="rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold">
              {b}
            </span>
          ))}
        </div>
      );
    case "offerings":
      return (
        <ul className="grid gap-1.5">
          {words.offerings?.map((o, i) => (
            <li key={i}>
              <span className="font-semibold">{o.title}</span>
              {o.description ? <span className="block text-muted">{o.description}</span> : null}
            </li>
          ))}
        </ul>
      );
    case "details":
      return (
        <ul className="grid gap-2">
          {words.details?.map((d, i) => (
            <li key={i}>
              <span className="font-semibold">{d.title}</span>
              <span className="block text-muted">{d.text}</span>
            </li>
          ))}
        </ul>
      );
    case "steps":
      return (
        <ol className="grid gap-1.5">
          {words.steps?.map((s, i) => (
            <li key={i}>
              <span className="font-semibold">
                {i + 1}. {s.title}
              </span>
              {s.text ? <span className="block text-muted">{s.text}</span> : null}
            </li>
          ))}
        </ol>
      );
    case "faq":
      return (
        <ul className="grid gap-2">
          {words.faq?.map((f, i) => (
            <li key={i}>
              <span className="font-semibold">{f.q}</span>
              <span className="block text-muted">{f.a}</span>
            </li>
          ))}
        </ul>
      );
    case "cta":
      return (
        <p>
          <span className="font-semibold">{words.cta?.title}</span>
          {words.cta?.text ? <span className="block text-muted">{words.cta.text}</span> : null}
        </p>
      );
    case "seo":
      return (
        <p>
          <span className="block font-semibold text-[#1a0dab]">{words.seo?.title}</span>
          <span className="block text-muted">{words.seo?.description}</span>
        </p>
      );
  }
}

function Sparkle() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9L12 2zm7 12l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14z" />
    </svg>
  );
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />;
}
