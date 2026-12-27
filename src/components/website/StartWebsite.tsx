"use client";

import { useEffect, useMemo, useState } from "react";
import { useFeature } from "@/lib/features-client";
import { aiFillSite, fetchTemplates, saveSite, startSite, SiteError, type MySite, type TemplateCatalogue } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { BuildWithAi } from "./BuildWithAi";
import { DesignThumb } from "./DesignThumb";

const field = "h-11 w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const segment = "h-8 rounded-[8px] px-3 text-[13px] font-semibold capitalize";

/** The wording of the questions follows the kind of website chosen, so a church is never asked about its "business". */
const WORDS: Record<string, { noun: string; what: string; whatHint: string; special: string; specialHint: string; hours: string; hoursHint: string; address: string }> = {
  Church: {
    noun: "church",
    what: "What is your church about?",
    whatHint: "For example: A family church in Akure with Sunday celebration, midweek Bible study, youth and children's ministry.",
    special: "What do people love about your church?",
    specialHint: "Warm welcome, practical teaching, a strong youth group…",
    hours: "Service times",
    hoursHint: "Sunday 8am and 10:30am, Wednesday 5:30pm",
    address: "Where do you meet?",
  },
};
const DEFAULT_WORDS = {
  noun: "business",
  what: "What do you do or sell?",
  whatHint: "For example: Home-cooked Nigerian meals, jollof, soups and grills, with free delivery in town.",
  special: "What makes you special?",
  specialHint: "Fresh every morning, family recipes, open late…",
  hours: "Opening hours",
  hoursHint: "Mon–Sat, 8am–6pm",
  address: "Where are you?",
};

type Step = "kind" | "design" | "details" | "about";

/**
 * Starting a website, one question at a time: what it is for, which design (look around it first, skipped when
 * there is only one), its name and address, then a few optional questions about the business. Plain facts (phone,
 * hours, address) go straight in; the AI writes the descriptive words. Only finished designs are offered.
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
  const [what, setWhat] = useState("");
  const [special, setSpecial] = useState("");
  const [area, setArea] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameNumber, setSameNumber] = useState(true);
  const [hours, setHours] = useState("");
  const [phase, setPhase] = useState("");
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
        setStep(c.categories.length > 1 ? "kind" : c.templates.filter((t) => t.category === first.category).length > 1 ? "design" : "details");
      })
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : "We couldn't load the designs."));
    return () => {
      alive = false;
    };
  }, []);

  const designs = useMemo(() => catalogue?.templates.filter((t) => t.category === category) ?? [], [catalogue, category]);
  const chosen = catalogue?.templates.find((t) => t.key === templateKey);
  const steps: Step[] = [
    ...(catalogue && catalogue.categories.length > 1 ? (["kind"] as Step[]) : []),
    ...(designs.length > 1 ? (["design"] as Step[]) : []),
    "details",
    "about",
  ];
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

  /** What the owner told us in plain words, as one description for the AI to write from. */
  const description = [what.trim(), area.trim() && `Based at ${area.trim()}.`, special.trim() && `What makes us special: ${special.trim()}`].filter(Boolean).join(" ");
  const wantsAi = aiFill && description.length >= 15;

  async function start(withAnswers: boolean) {
    setBusy(true);
    setError("");
    setErrors({});
    setPhase("Setting up your pages…");
    try {
      let site = await startSite({ template_key: templateKey, mode, title: title.trim(), ...(address.trim() ? { name: address.trim().toLowerCase() } : {}) });
      const notes: string[] = [];

      // Plain facts go straight in, no AI needed.
      const contact = withAnswers
        ? Object.fromEntries(Object.entries({ phone: phone.trim(), whatsapp: (sameNumber ? phone : whatsapp).trim(), address: area.trim(), hours: hours.trim() }).filter(([, v]) => v))
        : {};
      if (Object.keys(contact).length > 0) {
        setPhase("Adding your details…");
        try {
          site = await saveSite({ contact: { ...site.contact, ...contact } });
        } catch (e) {
          notes.push(`We couldn't save your contact details. ${e instanceof Error ? e.message : ""} Add them under Business details.`);
        }
      }

      // The website exists now; if the AI can't help, the owner simply keeps the starter words.
      if (withAnswers && wantsAi) {
        setPhase("Writing the words of your website…");
        try {
          const filled = await aiFillSite(description);
          site = filled.data;
          if (filled.message) notes.push(filled.message);
        } catch (e) {
          notes.push(`Your website is ready. ${e instanceof Error ? e.message : "We couldn't fill in the words."} You can try again from the editor.`);
        }
      }
      onStarted(site, notes.join(" ") || undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      if (e instanceof SiteError) {
        setErrors(e.errors);
        // A problem with the name or address belongs on the step that asks for it.
        if (e.errors.name || e.errors.title) setStep("details");
      }
      setBusy(false);
      setPhase("");
    }
  }

  const w = WORDS[category] ?? DEFAULT_WORDS;

  if (loadError) return <p role="alert" className="mx-auto max-w-4xl text-sm text-red-600">{loadError}</p>;
  if (!catalogue || !step) return <p className="mx-auto max-w-4xl text-sm text-muted">Loading designs…</p>;

  return (
    <div className={cn("mx-auto flex h-full min-h-0 flex-col", step === "design" ? "max-w-6xl" : "max-w-5xl")}>
      <div className="shrink-0">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">Step {at + 1} of {steps.length}</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
        {step === "kind" && "What is your website for?"}
        {step === "design" && "Pick a design"}
        {step === "details" && "Name your website"}
        {step === "about" && `A little about your ${w.noun}`}
      </h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        {step === "kind" && "We will show you designs made for it."}
        {step === "design" && "Look around it first. You can change its colours, photos, words and the look of each part afterwards, and hide anything you don't need."}
        {step === "details" && "You can change all of this later."}
        {step === "about" && "Everything here is optional. It saves you typing: we put your details in and write the words of your website. You check it all before it goes live."}
      </p>
      </div>

      <div className={cn("min-h-0 flex-1", step === "design" ? "mt-4 overflow-y-auto lg:overflow-hidden" : "overflow-y-auto pb-6")}>

      {at === 0 && aiFill && !busy && (
        <BuildWithAi designKeys={catalogue.templates.map((t) => t.key)} defaultTitle={defaultTitle} onStarted={onStarted} />
      )}

      {step === "kind" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalogue.categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                pickCategory(c);
                setStep(catalogue.templates.filter((t) => t.category === c).length > 1 ? "design" : "details");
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
        <div className="grid gap-4 lg:h-full lg:grid-cols-[260px_1fr]">
          <div className="space-y-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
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

          <div className="flex min-h-0 flex-col rounded-[16px] border border-line bg-sand p-3">
            <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2">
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
              <span className="flex-1" />
              <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold underline">Open full size</a>
              {at > 0 && (
                <button type="button" onClick={() => setStep(steps[at - 1])} className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-[14px] font-semibold hover:border-ink/40">Back</button>
              )}
              <button type="button" onClick={() => setStep("details")} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-3">Use {chosen.name}</button>
            </div>
            <iframe
              key={previewUrl}
              title={`${chosen.name} preview`}
              src={previewUrl}
              className={cn("mx-auto block h-[70vh] min-h-0 rounded-[12px] border border-line-strong bg-white lg:h-auto lg:flex-1", device === "phone" ? "w-[390px] max-w-full" : "w-full")}
            />
          </div>
        </div>
      )}

      {step === "details" && (
        <div className="mt-6 grid gap-4 rounded-[16px] border border-line bg-card p-4 sm:grid-cols-2 sm:p-5">
          <label className="block">
            <span className="text-sm font-semibold">Name of your {w.noun}</span>
            <input className={cn(field, "mt-1.5")} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
            {errors.title && <span className="mt-1 block text-[13px] text-red-600">{errors.title[0]}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-semibold">Website address</span>
            <span className="mt-1.5 flex items-center gap-2">
              <input className={field} value={address} maxLength={30} placeholder="gracechapel" autoCapitalize="none" onChange={(e) => setAddress(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
              <span className="shrink-0 text-sm text-muted">.rezlify.com</span>
            </span>
            {errors.name ? <span className="mt-1 block text-[13px] text-red-600">{errors.name[0]}</span> : <span className="mt-1 block text-[13px] text-subtle">Letters, numbers and dashes. Leave it empty and we&rsquo;ll make one from your name. You can change it later.</span>}
          </label>
          {errors.template_key && <p className="text-[13px] text-red-600 sm:col-span-2">{errors.template_key[0]}</p>}
        </div>
      )}

      {step === "about" && (
        <div className="mt-6 grid gap-4 rounded-[16px] border border-line bg-card p-4 sm:grid-cols-2 sm:p-5">
          {aiFill && (
            <>
              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold">{w.what}</span>
                <textarea className="mt-1.5 min-h-[88px] w-full rounded-[12px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none" value={what} maxLength={500} placeholder={w.whatHint} onChange={(e) => setWhat(e.target.value)} />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold">{w.special} <span className="font-normal text-muted">(one line)</span></span>
                <input className={cn(field, "mt-1.5")} value={special} maxLength={200} placeholder={w.specialHint} onChange={(e) => setSpecial(e.target.value)} />
              </label>
            </>
          )}
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold">{w.address}</span>
            <input className={cn(field, "mt-1.5")} value={area} maxLength={160} placeholder="12 Oba Adesida Road, Akure" onChange={(e) => setArea(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Phone number</span>
            <input className={cn(field, "mt-1.5")} value={phone} maxLength={30} inputMode="tel" placeholder="0803 123 4567" onChange={(e) => setPhone(e.target.value)} />
          </label>
          <div className="block">
            <span className="text-sm font-semibold">WhatsApp number</span>
            <input className={cn(field, "mt-1.5")} value={sameNumber ? phone : whatsapp} disabled={sameNumber} maxLength={30} inputMode="tel" placeholder="0803 123 4567" onChange={(e) => setWhatsapp(e.target.value)} />
            <label className="mt-1.5 flex items-center gap-2 text-[13px] text-muted">
              <input type="checkbox" className="size-4" checked={sameNumber} onChange={(e) => setSameNumber(e.target.checked)} />
              Same as my phone number
            </label>
          </div>
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold">{w.hours}</span>
            <input className={cn(field, "mt-1.5")} value={hours} maxLength={120} placeholder={w.hoursHint} onChange={(e) => setHours(e.target.value)} />
          </label>
        </div>
      )}

      {busy && phase && (
        <div role="status" className="mt-4 flex items-center gap-3 rounded-[14px] border border-line bg-card px-4 py-3 text-sm font-semibold">
          <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-brand-500" aria-hidden="true" />
          {phase}
        </div>
      )}

      {error && !Object.keys(errors).length && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

      <div className={cn("mt-5 flex flex-wrap items-center gap-3", step === "design" && "hidden")}>
        {at > 0 && (
          <button type="button" disabled={busy} onClick={() => setStep(steps[at - 1])} className="inline-flex h-12 items-center rounded-[12px] border border-line-strong bg-card px-6 text-[15px] font-semibold hover:border-ink/40">Back</button>
        )}
        {step === "details" && (
          <button type="button" disabled={title.trim().length < 2} onClick={() => setStep("about")} className="inline-flex h-12 items-center rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">Next</button>
        )}
        {step === "about" && (
          <>
            <button type="button" disabled={busy || title.trim().length < 2} onClick={() => void start(true)} className="inline-flex h-12 items-center rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
              {busy ? "Building…" : wantsAi ? "Build my website" : "Start my website"}
            </button>
            <button type="button" disabled={busy} onClick={() => void start(false)} className="text-sm font-semibold text-muted underline underline-offset-2 hover:text-ink disabled:opacity-50">Skip for now</button>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
