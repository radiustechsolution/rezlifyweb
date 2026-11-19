"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChoiceChip, FieldError } from "@/components/sell/Fields";
import { fieldClass, labelClass } from "@/components/sell/types";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { clearBookingDraft, readBookingDraft } from "@/lib/bookingDraft";
import { isAsked, meetLabel, whenLabel, type Booking, type BookingField, type BookingFormData } from "@/lib/bookings";
import { useSession, useSessionStatus } from "@/lib/session";
import type { ServiceMode } from "@/lib/trades";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<string, string>>;
type Photo = { id: string; file: File; url: string };

const MAX_MB = 10;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
      <h2 className="text-lg font-extrabold tracking-[-0.01em]">{title}</h2>
      {hint ? <p className="mt-0.5 text-sm text-muted">{hint}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** Today in Lagos as YYYY-MM-DD, for the date picker's earliest day. */
function todayInLagos(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

const modeHint: Record<ServiceMode, string> = {
  home: "At your home, office or event",
  walk_in: "At their shop, salon or workshop",
  drop_off: "Leave it with them and collect it when it's done",
  online: "Chat, calls and files through Rezlify, from wherever you are",
};

/** One trade question: chips for short choices, a list for long ones, or a text box. */
function Question({ field, value, error, onChange }: { field: BookingField; value: string; error?: string; onChange: (v: string) => void }) {
  const id = `q-${field.key}`;
  const label = (
    <>
      {field.label}
      {!field.required ? <span className="font-normal text-muted"> (optional)</span> : null}
    </>
  );

  if (field.type === "select" && (field.options?.length ?? 0) <= 4) {
    return (
      <div data-error={error ? "true" : undefined}>
        <p className={labelClass}>{label}</p>
        <div className="flex flex-wrap gap-2">
          {field.options?.map((o) => (
            <ChoiceChip key={o} active={value === o} onClick={() => onChange(value === o && !field.required ? "" : o)}>
              {o}
            </ChoiceChip>
          ))}
        </div>
        <FieldError message={error} />
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div data-error={error ? "true" : undefined}>
        <FilterSelect
          label={field.label}
          name={field.key}
          placeholder="Choose one"
          value={value}
          onChange={onChange}
          options={(field.options ?? []).map((o) => ({ id: o, label: o }))}
          clearable={!field.required}
        />
        <FieldError message={error} />
      </div>
    );
  }

  return (
    <div data-error={error ? "true" : undefined}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {field.type === "textarea" ? (
        <textarea
          id={id}
          rows={3}
          value={value}
          maxLength={1000}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={`${fieldClass} h-auto resize-y py-3 leading-relaxed`}
        />
      ) : (
        <input
          id={id}
          value={value}
          maxLength={field.type === "number" ? 6 : 120}
          inputMode={field.type === "number" ? "numeric" : undefined}
          onChange={(e) => onChange(field.type === "number" ? e.target.value.replace(/\D/g, "") : e.target.value)}
          placeholder={field.placeholder}
          className={cn(fieldClass, field.type === "number" && "max-w-[12rem]")}
        />
      )}
      {field.hint ? <p className="mt-1.5 text-xs text-muted">{field.hint}</p> : null}
      <FieldError message={error} />
    </div>
  );
}

/**
 * Book an artisan: the trade's own questions (a tailor asks about the garment and fabric,
 * a mechanic about the car), what they need, photos, when, and how they'll meet.
 * Nothing is paid here: the artisan answers first.
 */
export function BookingForm({ data }: { data: BookingFormData }) {
  const session = useSessionStatus();
  const me = useSession();
  const { shop } = data;

  const [tradeSlug, setTradeSlug] = useState(data.trades[0]?.slug ?? "");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [mode, setMode] = useState<ServiceMode | "">(shop.modes.length === 1 ? shop.modes[0] : "");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const [fromDraft, setFromDraft] = useState(false);

  // What they described on Book an artisan, if it was for one of this artisan's trades.
  useEffect(() => {
    const draft = readBookingDraft();
    if (!draft || !data.trades.some((t) => t.slug === draft.trade)) return;
    setTradeSlug(draft.trade);
    setNote((n) => (n.trim() ? n : draft.note.slice(0, 1500)));
    setFromDraft(true);
  }, [data.trades]);

  const trade = data.trades.find((t) => t.slug === tradeSlug) ?? data.trades[0];
  const form = trade.form;
  const asked = form.fields.filter((f) => isAsked(f, answers));

  function answer(key: string, value: string) {
    setAnswers((a) => ({ ...a, [key]: value }));
    setErrors((e) => ({ ...e, [`details.${key}`]: undefined }));
  }

  function addPhotos(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") && f.size <= MAX_MB * 1024 * 1024);
    const added = files.slice(0, form.photos.max - photos.length).map((file) => ({ id: `${file.name}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file) }));
    setPhotos((p) => [...p, ...added]);
    if (photoInput.current) photoInput.current.value = "";
  }

  function removePhoto(id: string) {
    setPhotos((list) => {
      const p = list.find((x) => x.id === id);
      if (p) URL.revokeObjectURL(p.url);
      return list.filter((x) => x.id !== id);
    });
  }

  function check(): Errors {
    const e: Errors = {};
    for (const f of asked) {
      if (f.required && !(answers[f.key] ?? "").trim()) e[`details.${f.key}`] = f.type === "select" ? "Choose one." : "Fill this in.";
    }
    if (note.trim().length < 10) e.note = "Tell them a little more about what you need.";
    if (!date) e.when = form.when.type === "datetime" ? "Choose the day and time." : "Choose the date.";
    else if (form.when.type === "datetime" && !time) e.when = "Choose the time too.";
    if (!mode) e.mode = "Choose how you want to meet.";
    if (mode === "home" && address.trim().length < 5) e.address = "Enter the address they should come to.";
    return e;
  }

  async function submit() {
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) {
      window.requestAnimationFrame(() => document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }

    const body = new FormData();
    body.set("trade", trade.slug);
    body.set("mode", mode);
    body.set("when", form.when.type === "datetime" ? `${date}T${time}` : date);
    body.set("note", note.trim());
    for (const f of asked) {
      const v = (answers[f.key] ?? "").trim();
      if (v) body.set(`details[${f.key}]`, v);
    }
    if (mode === "home") {
      body.set("address", address.trim());
      if (landmark.trim()) body.set("landmark", landmark.trim());
    }
    photos.forEach((p) => body.append("photos[]", p.file));

    setSending(true);
    try {
      const res = await fetch(`/api/shops/${shop.slug}/bookings`, { method: "POST", body, headers: { Accept: "application/json" } });
      const json = (await res.json().catch(() => ({}))) as { data?: Booking; message?: string; errors?: Record<string, string[]> };
      if (!res.ok || !json.data) {
        const next: Errors = {};
        for (const [k, v] of Object.entries(json.errors ?? {})) next[k.startsWith("photos") ? "photos" : k] = v[0];
        if (!Object.keys(next).length) next.form = json.message ?? "We couldn't send your request. Please try again.";
        setErrors(next);
        window.requestAnimationFrame(() => document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
        return;
      }
      setDone(json.data);
      clearBookingDraft();
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  }

  if (session === "guest") {
    return (
      <div className="rounded-[20px] border border-line bg-card p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
        <h2 className="text-lg font-extrabold">Sign in to book {shop.name}</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">So they can answer you, and you can follow your booking. It only takes a minute.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href={`/login?next=${encodeURIComponent(`/shops/${shop.slug}/book`)}`} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
            Sign in
          </Link>
          <Link
            href={`/login?mode=register&next=${encodeURIComponent(`/shops/${shop.slug}/book`)}`}
            className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold"
          >
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  if (me && me.id === shop.ownerId) {
    return (
      <div className="rounded-[20px] border border-line bg-card p-6 text-center sm:p-8">
        <h2 className="text-lg font-extrabold">This is your business</h2>
        <p className="mt-1.5 text-sm text-muted">Customers book you from this page. Their requests show in your bookings.</p>
        <Link href="/account/bookings?tab=requests" className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          See booking requests
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div ref={topRef} className="scroll-mt-24 rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-brand-700">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h2 className="mt-4 text-xl font-extrabold tracking-[-0.01em]">Request sent to {shop.name}</h2>
        <p className="mt-1.5 text-sm text-muted">
          {done.trade.name} · {whenLabel(done.wantedAt, done.whenType)} · {meetLabel[done.mode].customer}
        </p>
        <p className="mt-4 text-sm text-ink-3">
          They have up to {data.answerWithinHours} hours to accept. We&apos;ll email you when they answer. You don&apos;t pay anything yet.
        </p>
        <p className="mt-1 text-xs text-muted">Reference {done.reference}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/account/bookings" className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
            See my bookings
          </Link>
          <Link href={`/shops/${shop.slug}`} className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold">
            Back to {shop.name}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-5">
      <Section title="What do you need?" hint={`Answer a few questions so ${shop.name} knows what to expect.`}>
        {data.trades.length > 1 ? (
          <div>
            <p className={labelClass}>Service</p>
            <div className="flex flex-wrap gap-2">
              {data.trades.map((t) => (
                <ChoiceChip
                  key={t.slug}
                  active={t.slug === trade.slug}
                  onClick={() => {
                    setTradeSlug(t.slug);
                    setAnswers({});
                    setErrors({});
                  }}
                >
                  {t.name}
                </ChoiceChip>
              ))}
            </div>
          </div>
        ) : null}

        {asked.map((f) => (
          <Question key={`${trade.slug}-${f.key}`} field={f} value={answers[f.key] ?? ""} error={errors[`details.${f.key}`]} onChange={(v) => answer(f.key, v)} />
        ))}

        <div data-error={errors.note ? "true" : undefined}>
          <label htmlFor="book-note" className={labelClass}>
            {form.note.label}
          </label>
          <textarea
            id="book-note"
            rows={4}
            value={note}
            maxLength={1500}
            onChange={(e) => {
              setNote(e.target.value);
              setFromDraft(false);
            }}
            placeholder={form.note.placeholder}
            className={`${fieldClass} h-auto resize-y py-3 leading-relaxed`}
          />
          {fromDraft ? <p className="mt-1.5 text-xs text-muted">Filled in from what you described. Change anything you like.</p> : null}
          <FieldError message={errors.note} />
        </div>

        <div data-error={errors.photos ? "true" : undefined}>
          <p className={labelClass}>{form.photos.label}</p>
          <input ref={photoInput} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {photos.map((p) => (
              <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl border border-line bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(p.id)}
                  aria-label="Remove photo"
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white"
                >
                  <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
            ))}
            {photos.length < form.photos.max ? (
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong bg-paper text-xs font-semibold text-ink-3 hover:border-ink/30"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add
              </button>
            ) : null}
          </div>
          <FieldError message={errors.photos} />
        </div>
      </Section>

      <Section title="When and where">
        <div data-error={errors.when ? "true" : undefined}>
          <p className={labelClass}>{form.when.label}</p>
          <div className="flex flex-wrap gap-2">
            <input
              type="date"
              aria-label="Date"
              value={date}
              min={todayInLagos()}
              onChange={(e) => setDate(e.target.value)}
              className={cn(fieldClass, "w-auto min-w-[11rem]")}
            />
            {form.when.type === "datetime" ? (
              <input type="time" aria-label="Time" value={time} onChange={(e) => setTime(e.target.value)} className={cn(fieldClass, "w-auto min-w-[8rem]")} />
            ) : null}
          </div>
          <FieldError message={errors.when} />
        </div>

        <div data-error={errors.mode ? "true" : undefined}>
          <p className={labelClass}>How do you want to meet?</p>
          <div className="grid gap-2">
            {shop.modes.map((m) => {
              const on = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setMode(m)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                    on ? "border-ink bg-sand" : "border-line-strong bg-card hover:border-ink/30",
                  )}
                >
                  <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-ink" : "border-line-strong")}>
                    {on ? <span className="h-2.5 w-2.5 rounded-full bg-ink" /> : null}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{meetLabel[m].customer}</span>
                    <span className="block text-xs text-muted">
                      {m === "home" && shop.travelKm ? `${modeHint.home}. They travel up to ${shop.travelKm} km.` : modeHint[m]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <FieldError message={errors.mode} />
        </div>

        {mode === "home" ? (
          <>
            <div data-error={errors.address ? "true" : undefined}>
              <label htmlFor="book-address" className={labelClass}>
                Address they should come to
              </label>
              <input
                id="book-address"
                value={address}
                maxLength={200}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 14 Arakale Road, Akure"
                className={fieldClass}
              />
              <p className="mt-1.5 text-xs text-muted">Only {shop.name} sees this.</p>
              <FieldError message={errors.address} />
            </div>
            <div>
              <label htmlFor="book-landmark" className={labelClass}>
                Landmark <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="book-landmark"
                value={landmark}
                maxLength={120}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Behind the filling station"
                className={fieldClass}
              />
            </div>
          </>
        ) : null}
      </Section>

      {errors.form ? (
        <p role="alert" data-error="true" className="rounded-2xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger-600">
          {errors.form}
        </p>
      ) : null}

      <div className="sticky bottom-0 z-30 -mx-4 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={sending || session === "loading"}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-ink px-8 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-60 sm:w-auto"
        >
          {sending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
          {sending ? "Sending…" : "Send request"}
        </button>
        <p className="mt-2 text-xs text-muted">
          You don&apos;t pay anything now. {shop.name} has up to {data.answerWithinHours} hours to accept.
        </p>
      </div>
    </div>
  );
}
