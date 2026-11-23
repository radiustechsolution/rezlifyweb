"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/**
 * "Talk to our experts": ask our team to build and host a custom website.
 * What they need (tick boxes), budget, timeline, details and how to reach them.
 * Our team gets an email and follows up; they get a copy with a reference.
 */

type Choice = { key: string; label: string };
type Options = { needs: Choice[]; budgets: Choice[]; timelines: Choice[]; contactBy: Choice[] };

const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3.5 text-[15px] focus:border-ink/40 focus:outline-none";
const label = "mb-1.5 block text-sm font-semibold";

export function ExpertsForm({ compact = false }: { compact?: boolean }) {
  const me = useSession();
  const [options, setOptions] = useState<Options | null>(null);
  const [needs, setNeeds] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [details, setDetails] = useState("");
  const [contactBy, setContactBy] = useState("whatsapp");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [business, setBusiness] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/site-requests/options", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((o: Options) => setOptions(o))
      .catch(() => setError("We couldn't load the form. Please refresh."));
  }, []);

  // Signed in: fill in what we already know.
  useEffect(() => {
    if (!me) return;
    setName((v) => v || me.name);
    setEmail((v) => v || me.email);
    setPhone((v) => v || me.phone || "");
  }, [me]);

  async function send() {
    setBusy(true);
    setError("");
    setErrors({});
    try {
      const res = await fetch("/api/site-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, phone: phone || null, business_name: business || null, needs, budget, timeline, details: details || null, contact_by: contactBy }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
      if (!res.ok) {
        if (body.errors) {
          setErrors(Object.fromEntries(Object.entries(body.errors).map(([k, v]) => [k.split(".")[0], v[0]])));
          setError("Please check the highlighted parts.");
        } else {
          setError(res.status === 429 ? "You've sent a few requests already. Our team will be in touch soon." : (body.message ?? "Something went wrong. Please try again."));
        }
        return;
      }
      setDone(body.message ?? "Thanks! Our team will reach you within one working day.");
    } catch {
      setError("No internet connection. Please check and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-xl text-brand-700">✓</span>
        <p className="mt-3 text-lg font-extrabold">Request sent</p>
        <p className="mt-1 text-sm text-muted">{done}</p>
        <p className="mt-1 text-xs text-muted">We&apos;ve emailed you a copy.</p>
      </div>
    );
  }

  const err = (k: string) => (errors[k] ? <p className="mt-1 text-xs font-medium text-danger-600">{errors[k]}</p> : null);
  const chip = (on: boolean) => cn("inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold", on ? "border-ink bg-sand" : "border-line-strong bg-card hover:border-ink/30");

  return (
    <div className={cn("space-y-6 rounded-2xl border border-line bg-card", compact ? "p-4" : "p-5 sm:p-6")}>
      {!options ? (
        <p className="text-sm text-muted">{error || "Loading…"}</p>
      ) : (
        <>
          <div>
            <span className={label}>What do you need?</span>
            <div className={cn("grid gap-2", !compact && "sm:grid-cols-2")}>
              {options.needs.map((n) => {
                const on = needs.includes(n.key);
                return (
                  <label key={n.key} className={cn(chip(on), "cursor-pointer")}>
                    <input type="checkbox" checked={on} onChange={() => setNeeds((v) => (on ? v.filter((x) => x !== n.key) : [...v, n.key]))} className="h-4 w-4 shrink-0 accent-ink" />
                    {n.label}
                  </label>
                );
              })}
            </div>
            {err("needs")}
          </div>

          <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
            <div>
              <label className={label} htmlFor="xp-budget">
                Budget
              </label>
              <select id="xp-budget" value={budget} onChange={(e) => setBudget(e.target.value)} className={field}>
                <option value="">Choose…</option>
                {options.budgets.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label}
                  </option>
                ))}
              </select>
              {err("budget")}
            </div>
            <div>
              <label className={label} htmlFor="xp-when">
                When do you need it?
              </label>
              <select id="xp-when" value={timeline} onChange={(e) => setTimeline(e.target.value)} className={field}>
                <option value="">Choose…</option>
                {options.timelines.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
              {err("timeline")}
            </div>
          </div>

          <div>
            <label className={label} htmlFor="xp-details">
              Tell us more <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="xp-details"
              rows={4}
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. A website for my bakery where people can order cakes for a date and pay online. I like how … looks."
              className="w-full rounded-[10px] border border-line-strong bg-card px-3.5 py-2.5 text-[15px] focus:border-ink/40 focus:outline-none"
            />
            {err("details")}
          </div>

          <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
            <div>
              <label className={label} htmlFor="xp-name">
                Your name
              </label>
              <input id="xp-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
              {err("name")}
            </div>
            <div>
              <label className={label} htmlFor="xp-biz">
                Business name <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id="xp-biz" value={business} maxLength={120} onChange={(e) => setBusiness(e.target.value)} className={field} autoComplete="organization" />
            </div>
            <div>
              <label className={label} htmlFor="xp-email">
                Email
              </label>
              <input id="xp-email" type="email" value={email} maxLength={160} onChange={(e) => setEmail(e.target.value)} className={field} autoComplete="email" />
              {err("email")}
            </div>
            <div>
              <label className={label} htmlFor="xp-phone">
                Phone {contactBy === "email" ? <span className="font-normal text-muted">(optional)</span> : null}
              </label>
              <input id="xp-phone" type="tel" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} placeholder="0803 123 4567" className={field} autoComplete="tel" />
              {err("phone")}
            </div>
          </div>

          <div>
            <span className={label}>How should we reach you?</span>
            <div className="flex flex-wrap gap-2">
              {options.contactBy.map((c) => (
                <button key={c.key} type="button" onClick={() => setContactBy(c.key)} aria-pressed={contactBy === c.key} className={chip(contactBy === c.key)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {error ? <p className="text-sm font-medium text-danger-600">{error}</p> : null}
          <div>
            <button
              type="button"
              disabled={busy || !needs.length || !budget || !timeline || name.trim().length < 2 || !email.trim()}
              onClick={() => void send()}
              className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-ink px-6 text-[15px] font-bold text-white hover:bg-ink-3 disabled:opacity-50 sm:w-auto"
            >
              {busy ? "Sending…" : "Send to our experts"}
            </button>
            <p className="mt-2 text-xs text-muted">We reply within one working day with questions and a quote. No payment now.</p>
          </div>
        </>
      )}
    </div>
  );
}
