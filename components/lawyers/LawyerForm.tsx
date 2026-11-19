"use client";

import { useEffect, useRef, useState } from "react";
import { LawyerError, sendLawyerDetails, type MyLawyer } from "@/lib/lawyers";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<string, string>>;

const field = "w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const label = "mb-1.5 flex items-baseline justify-between text-sm font-semibold text-ink";

/**
 * Lawyer details for our team to check: enrolment number, year of call, NBA branch, firm,
 * areas of practice, languages, how they meet clients, contact, and the call-to-bar certificate.
 */
export function LawyerForm({ data, onClose, onSent }: { data: MyLawyer; onClose: () => void; onSent: (d: MyLawyer) => void }) {
  const prev = data.profile;
  const resend = prev !== null;
  const editingApproved = prev?.status === "approved";
  const [scn, setScn] = useState(prev?.enrolmentNumber ?? "");
  const [year, setYear] = useState(prev ? String(prev.callYear) : "");
  const [branch, setBranch] = useState(prev?.nbaBranch ?? "");
  const [firm, setFirm] = useState(prev?.firm ?? "");
  const [areas, setAreas] = useState<string[]>(prev?.practiceAreas ?? []);
  const [langs, setLangs] = useState<string[]>(prev?.languages ?? ["English"]);
  const [consults, setConsults] = useState<string[]>(prev?.consults ?? ["in_person"]);
  const [phone, setPhone] = useState(prev?.contactPhone ?? "");
  const [email, setEmail] = useState(prev?.contactEmail ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const thisYear = new Date().getFullYear();

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
    };
  }, [busy, onClose]);

  const toggle = (list: string[], set: (l: string[]) => void, v: string, max = 99) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v]);

  function check(): Errors {
    const e: Errors = {};
    if (scn.trim().length < 3) e.enrolment_number = "Enter your Supreme Court enrolment number (SCN).";
    const y = Number(year);
    if (!y || y < 1960 || y > thisYear) e.call_year = "Enter the year you were called to the bar.";
    if (branch.trim().length < 2) e.nba_branch = "Enter your NBA branch, e.g. Akure or Ikeja.";
    if (!areas.length) e.practice_areas = "Choose at least one area of practice.";
    if (!consults.length) e.consults = "Choose how you meet clients.";
    if (!/^(\+?234|0)[789][01]\d{8}$/.test(phone.replace(/[\s\-().]/g, ""))) e.contact_phone = "Enter a Nigerian mobile number, e.g. 08031234567.";
    if (!file && !resend) e.certificate = "Upload your call-to-bar certificate.";
    return e;
  }

  async function send() {
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) return;

    const form = new FormData();
    form.set("enrolment_number", scn.trim());
    form.set("call_year", year);
    form.set("nba_branch", branch.trim());
    if (firm.trim()) form.set("firm", firm.trim());
    areas.forEach((a) => form.append("practice_areas[]", a));
    langs.forEach((l) => form.append("languages[]", l));
    consults.forEach((c) => form.append("consults[]", c));
    form.set("contact_phone", phone.trim());
    if (email.trim()) form.set("contact_email", email.trim());
    if (file) form.set("certificate", file);

    setBusy(true);
    try {
      onSent(await sendLawyerDetails(form));
    } catch (err) {
      if (err instanceof LawyerError && Object.keys(err.errors).length) {
        const next: Errors = {};
        for (const [k, v] of Object.entries(err.errors)) next[k.split(".")[0]] = v[0];
        setErrors(next);
      } else {
        setErrors({ form: err instanceof Error ? err.message : "We couldn't send your details." });
      }
    } finally {
      setBusy(false);
    }
  }

  const err = (k: string) => (errors[k] ? <p className="mt-1.5 text-xs font-medium text-danger-600">{errors[k]}</p> : null);
  const chip = (on: boolean) =>
    cn("h-9 rounded-full border px-3 text-sm font-semibold transition-colors", on ? "border-ink bg-ink text-white" : "border-line-strong bg-card text-ink-3 hover:text-ink");

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="lawyer-form-title" className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] bg-card shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 id="lawyer-form-title" className="text-lg font-extrabold">
              {editingApproved ? "Change your details" : resend ? "Fix and send again" : "Your lawyer details"}
            </h2>
            <p className="text-xs text-muted">Our team checks these before you get the Verified lawyer badge.</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {editingApproved ? (
            <p className="rounded-xl bg-[#FBF7F0] px-3.5 py-2.5 text-sm text-[#5C3E24] ring-1 ring-[#E6D9C4]">
              We check changes again before they go live. Your paid time is kept, but your listing is hidden until we approve them, usually within a working day.
            </p>
          ) : null}
          {prev?.status === "rejected" && prev.reason ? <p className="rounded-xl bg-danger-50 px-3.5 py-2.5 text-sm text-danger-600">Last time: {prev.reason}</p> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lw-scn" className={label}>Supreme Court enrolment number</label>
              <input id="lw-scn" value={scn} maxLength={30} onChange={(e) => setScn(e.target.value)} placeholder="e.g. SCN012345" className={cn(field, "h-12 uppercase placeholder:normal-case")} />
              {err("enrolment_number")}
            </div>
            <div>
              <label htmlFor="lw-year" className={label}>Year of call</label>
              <input id="lw-year" inputMode="numeric" value={year} maxLength={4} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} placeholder={`e.g. ${thisYear - 8}`} className={cn(field, "h-12")} />
              {err("call_year")}
            </div>
            <div>
              <label htmlFor="lw-branch" className={label}>NBA branch</label>
              <input id="lw-branch" value={branch} maxLength={80} onChange={(e) => setBranch(e.target.value)} placeholder="e.g. Akure" className={cn(field, "h-12")} />
              {err("nba_branch")}
            </div>
            <div>
              <label htmlFor="lw-firm" className={label}>
                <span>Firm or chambers</span>
                <span className="text-xs font-normal text-muted">optional</span>
              </label>
              <input id="lw-firm" value={firm} maxLength={120} onChange={(e) => setFirm(e.target.value)} placeholder="e.g. Adeyemi & Co Chambers" className={cn(field, "h-12")} />
            </div>
          </div>

          <div>
            <p className={label}>
              <span>Areas of practice</span>
              <span className="text-xs font-normal text-muted">{areas.length}/6</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {data.options.practiceAreas.map((a) => (
                <button key={a} type="button" onClick={() => toggle(areas, setAreas, a, 6)} aria-pressed={areas.includes(a)} className={chip(areas.includes(a))}>
                  {a}
                </button>
              ))}
            </div>
            {err("practice_areas")}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className={label}>How you meet clients</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "in_person", label: "In person" },
                  { id: "online", label: "Online" },
                ].map((c) => (
                  <button key={c.id} type="button" onClick={() => toggle(consults, setConsults, c.id)} aria-pressed={consults.includes(c.id)} className={chip(consults.includes(c.id))}>
                    {c.label}
                  </button>
                ))}
              </div>
              {err("consults")}
            </div>
            <div>
              <p className={label}>Languages</p>
              <div className="flex flex-wrap gap-2">
                {data.options.languages.map((l) => (
                  <button key={l} type="button" onClick={() => toggle(langs, setLangs, l)} aria-pressed={langs.includes(l)} className={chip(langs.includes(l))}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lw-phone" className={label}>Phone for clients</label>
              <input id="lw-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08031234567" className={cn(field, "h-12")} />
              <p className="mt-1 text-xs text-muted">Shown on your listing, with WhatsApp.</p>
              {err("contact_phone")}
            </div>
            <div>
              <label htmlFor="lw-email" className={label}>
                <span>Email for clients</span>
                <span className="text-xs font-normal text-muted">optional</span>
              </label>
              <input id="lw-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="chambers@example.com" className={cn(field, "h-12")} />
              {err("contact_email")}
            </div>
          </div>

          <div>
            <p className={label}>
              <span>Call-to-bar certificate</span>
              <span className="text-xs font-normal text-muted">{resend ? "optional: we kept your last one" : "PDF or a clear photo"}</span>
            </p>
            <input ref={fileInput} type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <button type="button" onClick={() => fileInput.current?.click()} className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line-strong bg-paper px-4 py-4 text-left hover:border-ink/30">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4EEE4] text-[#7A5230]" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 3h7l4 4v14H7z" />
                  <path d="M14 3v4h4M10 13h5M10 16.5h5" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{file ? file.name : "Choose the certificate"}</span>
                <span className="block text-xs text-muted">Only our team sees it. Up to 10MB.</span>
              </span>
            </button>
            {err("certificate")}
          </div>

          {errors.form ? <p role="alert" className="rounded-xl bg-danger-50 px-3.5 py-2.5 text-sm font-medium text-danger-600">{errors.form}</p> : null}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} disabled={busy} className="inline-flex h-11 items-center rounded-[10px] px-4 text-sm font-semibold text-muted hover:text-ink">
            Cancel
          </button>
          <button type="button" onClick={() => void send()} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-60">
            {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
            {busy ? "Sending…" : "Send for checking"}
          </button>
        </footer>
      </div>
    </div>
  );
}
