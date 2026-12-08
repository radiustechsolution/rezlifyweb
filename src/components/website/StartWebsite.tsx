"use client";

import { useEffect, useMemo, useState } from "react";
import { useFeature } from "@/lib/features-client";
import { aiFillSite, fetchTemplates, startSite, SiteError, type MySite, type TemplateCatalogue } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { DesignThumb } from "./DesignThumb";

const field = "h-11 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const segment = "h-8 rounded-[8px] px-3 text-[13px] font-semibold capitalize";

type Step = "kind" | "design" | "details";

/**
 * Starting a website, one question at a time: what it is for, which design (look around it first), then its
 * name and address. A step with only one answer is skipped. Only finished designs are offered.
 */
export function StartWebsite({ defaultTitle, onStarted }: { defaultTitle: string; onStarted: (site: MySite, note?: string) => void }) {
  const [catalogue, setCatalogue] = useState<TemplateCatalogue | null>(null);
  const [loadError, setLoadError] = useState("");
  const [step, setStep] = useState<Step | null>(null);
  const [category, setCategory] = useState("");
  const [templateKey, setTemplateKey] = useState("");
  const [mode, setMode] = useState<"light" | "dark">("dark");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [title, setTitle] = useState(defaultTitle);
  const [address, setAddress] = useState("");
  const [about, setAbout] = useState("");
  const aiFill = useFeature("siteFill");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    let alive = true;
    fetchTemplates()
      .then((c) => {
        if (!alive) return;
        setCatalogue(c);
        const first = c.templates[0];
        if (!first) return setLoadError("There are no designs to choose from yet.");
        setCategory(first.category);
        setTemplateKey(first.key);
        setMode(first.mode);
        setStep(c.categories.length > 1 ? "kind" : "design");
      })
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : "We couldn't load the designs."));
    return () => {
      alive = false;
    };
  }, []);

  const designs = useMemo(() => catalogue?.templates.filter((t) => t.category === category) ?? [], [catalogue, category]);
  const chosen = catalogue?.templates.find((t) => t.key === templateKey);
  const steps: Step[] = catalogue && catalogue.categories.length > 1 ? ["kind", "design", "details"] : ["design", "details"];
  const at = step ? steps.indexOf(step) : 0;
  const previewUrl = chosen ? `/template-preview/${chosen.key}/${mode}` : "";

  function pickCategory(next: string) {
    setCategory(next);
    const first = catalogue?.templates.find((t) => t.category === next);
    if (first) pickDesign(first.key, first.mode);
  }

  function pickDesign(key: string, defaultMode: "light" | "dark") {
    setTemplateKey(key);
    setMode(defaultMode);
  }

  async function start() {
    setBusy(true);
    setError("");
    setErrors({});
    try {
      let site = await startSite({ template_key: templateKey, mode, title: title.trim(), ...(address.trim() ? { name: address.trim().toLowerCase() } : {}) });
      let note: string | undefined;
      // The website exists now; if the AI can't help, the owner simply keeps the starter words.
      if (aiFill && about.trim().length >= 15) {
        try {
          const filled = await aiFillSite(about.trim());
          site = filled.data;
          note = filled.message;
        } catch (e) {
          note = `Your website is ready. ${e instanceof Error ? e.message : "We couldn't fill in the words."} You can try again from the editor.`;
        }
      }
      onStarted(site, note);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      if (e instanceof SiteError) setErrors(e.errors);
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <p role="alert" className="mx-auto max-w-4xl text-sm text-red-600">{loadError}</p>;
  if (!catalogue || !step) return <p className="mx-auto max-w-4xl text-sm text-muted">Loading designs…</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">Step {at + 1} of {steps.length}</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
        {step === "kind" && "What is your website for?"}
        {step === "design" && "Pick a design"}
        {step === "details" && "Name your website"}
      </h1>
      <p className="mt-1 max-w-xl text-sm text-muted">
        {step === "kind" && "We will show you designs made for it."}
        {step === "design" && "Look around it first. You can change its colours, photos, words and the look of each part afterwards, and hide anything you don't need."}
        {step === "details" && "You can change all of this later."}
      </p>

      {step === "kind" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalogue.categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                pickCategory(c);
                setStep("design");
              }}
              className="rounded-[16px] border-2 border-line bg-card p-5 text-left hover:border-ink/40"
            >
              {(() => {
                const first = catalogue.templates.find((t) => t.category === c);
                return first ? <span className="mb-3 block"><DesignThumb designKey={first.key} mode={first.mode} name={first.name} /></span> : null;
              })()}
              <span className="block text-lg font-bold">{c}</span>
              <span className="mt-0.5 block text-[13px] text-muted">{(() => { const n = catalogue.templates.filter((t) => t.category === c).length; return n === 1 ? "1 design" : `${n} designs`; })()}</span>
            </button>
          ))}
          <p className="text-[13px] text-subtle sm:col-span-2 lg:col-span-3">More kinds of website are on the way.</p>
        </div>
      )}

      {step === "design" && chosen && (
        <div className="mt-6 grid gap-5 lg:grid-cols-[260px_1fr]">
          <div className="space-y-3">
            {designs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => pickDesign(t.key, t.mode)}
                aria-pressed={t.key === templateKey}
                className={cn("block w-full rounded-[16px] border-2 bg-card p-4 text-left transition", t.key === templateKey ? "border-ink" : "border-line hover:border-line-strong")}
              >
                <DesignThumb designKey={t.key} mode={t.mode} name={t.name} />
                <span className="mt-3 flex items-center gap-2 text-base font-bold">
                  <span className="size-3 rounded-full" style={{ background: t.accent }} aria-hidden="true" />
                  {t.name}
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-muted">{t.blurb}</span>
              </button>
            ))}
            <div className="rounded-[16px] border border-line bg-card p-4 text-[13px]">
              <p className="font-bold">{chosen.pages.length} pages included</p>
              <p className="mt-1 text-muted">{chosen.pages.map((p) => p.title).join(" · ")}</p>
            </div>
          </div>

          <div className="rounded-[16px] border border-line bg-sand p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex rounded-[10px] border border-line-strong p-0.5" role="group" aria-label="Light or dark">
                {(["light", "dark"] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cn(segment, mode === m ? "bg-ink text-white" : "text-muted hover:text-ink")}>{m}</button>
                ))}
              </span>
              <span className="inline-flex rounded-[10px] border border-line-strong p-0.5" role="group" aria-label="Screen size">
                {(["desktop", "phone"] as const).map((d) => (
                  <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={cn(segment, device === d ? "bg-ink text-white" : "text-muted hover:text-ink")}>{d}</button>
                ))}
              </span>
              <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold underline">Open full size</a>
            </div>
            <iframe
              key={previewUrl}
              title={`${chosen.name} preview`}
              src={previewUrl}
              className={cn("mx-auto block h-[65vh] rounded-[12px] border border-line-strong bg-white", device === "phone" ? "w-[390px] max-w-full" : "w-full")}
            />
          </div>
        </div>
      )}

      {step === "details" && (
        <div className="mt-6 grid gap-4 rounded-[16px] border border-line bg-card p-4 sm:grid-cols-2 sm:p-5">
          <label className="block">
            <span className="text-sm font-semibold">Name of your business</span>
            <input className={cn(field, "mt-1.5")} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
            {errors.title && <span className="mt-1 block text-[13px] text-red-600">{errors.title[0]}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-semibold">Website address</span>
            <span className="mt-1.5 flex items-center gap-2">
              <input className={field} value={address} maxLength={30} placeholder="gracechapel" autoCapitalize="none" onChange={(e) => setAddress(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
              <span className="shrink-0 text-sm text-muted">.rezlify.com</span>
            </span>
            {errors.name ? <span className="mt-1 block text-[13px] text-red-600">{errors.name[0]}</span> : <span className="mt-1 block text-[13px] text-subtle">Letters, numbers and dashes. You can choose later, but you need one to publish.</span>}
          </label>
          {aiFill && (
            <label className="block sm:col-span-2">
              <span className="text-sm font-semibold">Tell us about your business <span className="font-normal text-muted">(optional)</span></span>
              <textarea
                className="mt-1.5 min-h-[104px] w-full rounded-[12px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none"
                value={about}
                maxLength={800}
                placeholder="What you sell or do, where you are, who your customers are. For example: We sell fresh vegetables and groceries in Akure, with free delivery over ₦20,000."
                onChange={(e) => setAbout(e.target.value)}
              />
              <span className="mt-1 block text-[13px] text-subtle">We will write the words of your website from this. You check everything before it goes live, and can change any of it.</span>
            </label>
          )}
          {errors.template_key && <p className="text-[13px] text-red-600 sm:col-span-2">{errors.template_key[0]}</p>}
        </div>
      )}

      {error && !Object.keys(errors).length && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {at > 0 && (
          <button type="button" onClick={() => setStep(steps[at - 1])} className="inline-flex h-12 items-center rounded-[12px] border border-line-strong bg-card px-6 text-[15px] font-semibold hover:border-ink/40">Back</button>
        )}
        {step === "design" && (
          <button type="button" onClick={() => setStep("details")} className="inline-flex h-12 items-center rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-white hover:bg-ink-3">Use {chosen?.name}</button>
        )}
        {step === "details" && (
          <button type="button" disabled={busy || title.trim().length < 2} onClick={start} className="inline-flex h-12 items-center rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
            {busy ? (about.trim().length >= 15 && aiFill ? "Writing your website…" : "Starting…") : "Start my website"}
          </button>
        )}
      </div>
    </div>
  );
}
