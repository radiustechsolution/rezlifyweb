"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FieldError } from "@/components/sell/Fields";
import { fieldClass, labelClass } from "@/components/sell/types";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { TownPicker } from "@/components/ui/TownPicker";
import { failureMessage } from "@/lib/request-error";
import { shrinkImage } from "@/lib/shrink-image";
import { inNigeria, mapsLink, type ChangeItem, type MyBusiness, type MyShop } from "@/lib/business";
import { states } from "@/lib/mock/locations";
import { useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ArtisanFields, artisanValue, checkArtisan, type ArtisanValue } from "./ArtisanFields";

type Errors = Partial<Record<string, string>>;
type Result = { data?: MyShop; message?: string; errors?: Record<string, string[]> };

const MAX_PHOTOS = 10;
const MAX_MB = 10;

async function send(url: string, method: string, body?: FormData | object): Promise<{ ok: boolean; json: Result }> {
  const isForm = body instanceof FormData;
  const uploadMb = isForm ? [...body.values()].reduce((n, v) => n + (typeof v === "string" ? 0 : v.size), 0) / (1024 * 1024) : 0;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: isForm || !body ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    // No answer at all: say why, as a form message.
    return { ok: false, json: { message: failureMessage({ error, uploadMb }) } as Result };
  }
  const json = (await res.json().catch(() => ({}))) as Result;
  // Field problems (422) keep the API's words; anything else gets a clear reason.
  if (!res.ok && res.status !== 422) return { ok: false, json: { ...json, errors: undefined, message: failureMessage({ status: res.status, message: json.message, uploadMb }) } as Result };
  return { ok: res.ok, json };
}

/** Field errors from the API, keyed by the first part ("extra_trades.0" → "extra_trades"). */
function errorsFrom(json: Result, fallback: string): Errors {
  const e: Errors = {};
  for (const [k, v] of Object.entries(json.errors ?? {})) e[k.split(".")[0]] = v[0];
  if (!Object.keys(e).length) e.form = json.message ?? fallback;
  return e;
}

function Card({ title, hint, badge, children }: { title: string; hint?: string; badge?: "instant" | "checked"; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-[-0.01em]">{title}</h2>
          {hint ? <p className="mt-0.5 text-sm text-muted">{hint}</p> : null}
        </div>
        {badge ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
              badge === "instant" ? "bg-primary-soft text-brand-700" : "bg-amber-500/15 text-amber-900",
            )}
          >
            {badge === "instant" ? "Changes straight away" : "Checked by our team"}
          </span>
        ) : null}
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function SaveRow({ busy, saved, error, label = "Save", onClick }: { busy: boolean; saved: string; error?: string; label?: string; onClick: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
        {label}
      </button>
      {saved ? <span className="text-sm font-semibold text-brand-700">{saved}</span> : null}
      {error ? <span className="text-sm text-danger-600">{error}</span> : null}
    </div>
  );
}

/**
 * Edit an approved business. Small things change straight away (description, hours, landmark,
 * a pin fix, photos, how artisans work). Bigger ones wait for our team: name, a new address,
 * trades, the storefront photo, CAC. The page keeps the current details until they're approved.
 */
export function BusinessEdit() {
  const session = useSessionStatus();
  const router = useRouter();
  const [shop, setShop] = useState<MyShop | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (session === "guest") {
      router.replace(`/login?next=${encodeURIComponent("/account/business/edit")}`);
      return;
    }
    if (session !== "authenticated") return;
    let current = true;
    fetch("/api/me/business", { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ data: MyBusiness }>) : Promise.reject()))
      .then(({ data }) => {
        if (!current) return;
        if (!data.shop || data.shop.status !== "active") router.replace("/account/business");
        else setShop(data.shop);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [session, router]);

  function updated(next: MyShop, message?: string) {
    setShop(next);
    if (message) {
      setNotice(message);
      window.setTimeout(() => setNotice(""), 5000);
    }
  }

  const wrap = (children: React.ReactNode) => <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">{children}</div>;
  if (failed) return wrap(<p className="text-sm text-danger-600">We couldn&apos;t load your business. Please refresh to try again.</p>);
  if (!shop) return wrap(<p className="text-sm text-muted">Loading…</p>);

  return wrap(
    <>
      <div className="mb-6">
        <Link href={`/shops/${shop.slug}`} className="text-sm text-muted hover:text-ink">
          ← Your business page
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Edit {shop.name}</h1>
        <p className="mt-1 text-sm text-muted">
          Most changes show straight away. Your name, a new address, trades, storefront photo and CAC are checked by our team first; your page keeps the
          current details until then.
        </p>
        <Link href={`/shops/${shop.slug}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
          View your page
        </Link>
      </div>

      {notice ? <p className="mb-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}

      <div className="space-y-5">
        <Waiting shop={shop} onChange={updated} />
        <AboutCard shop={shop} onChange={updated} />
        <PhotosCard shop={shop} onChange={updated} />
        {shop.artisan && shop.servicesStatus !== null ? <ServicesCard shop={shop} onChange={updated} /> : null}
        <NameCard shop={shop} onChange={updated} />
        <LocationCard shop={shop} onChange={updated} />
        <CacCard shop={shop} onChange={updated} />
      </div>
    </>,
  );
}

type CardProps = { shop: MyShop; onChange: (shop: MyShop, message?: string) => void };

/** What's waiting for our team (with old → new), or what they last turned down. */
function Waiting({ shop, onChange }: CardProps) {
  const [busy, setBusy] = useState(false);
  const pending = shop.pendingChanges;
  const rejected = shop.changesRejected;
  if (!pending && !rejected) return null;

  async function withdraw() {
    if (!window.confirm("Withdraw these changes? Your page keeps its current details.")) return;
    setBusy(true);
    const { ok, json } = await send("/api/me/business/changes", "DELETE");
    setBusy(false);
    if (ok && json.data) onChange(json.data, "Withdrawn.");
  }

  if (!pending && rejected) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-ink-3">
        <p className="font-bold text-ink">Your last changes weren&apos;t approved ({rejected.items.join(", ").toLowerCase()})</p>
        <p className="mt-0.5">{rejected.reason}</p>
      </div>
    );
  }

  return (
    <section className="rounded-[20px] border border-amber-500/40 bg-amber-500/10 p-5">
      <p className="font-bold">Waiting for our team</p>
      <p className="mt-0.5 text-sm text-ink-3">Usually within a working day. Your page shows the current details until then.</p>
      <ul className="mt-3 space-y-2">
        {pending?.items.map((item) => (
          <ChangeRow key={item.field} item={item} />
        ))}
      </ul>
      <button type="button" disabled={busy} onClick={() => void withdraw()} className="mt-3 text-sm font-semibold text-danger-600 underline-offset-4 hover:underline">
        Withdraw these changes
      </button>
    </section>
  );
}

function ChangeRow({ item }: { item: ChangeItem }) {
  return (
    <li className="rounded-xl bg-card px-3.5 py-2.5 text-sm">
      <p className="text-xs font-semibold text-muted">{item.label}</p>
      {item.fromPhoto || item.toPhoto ? (
        <div className="mt-1.5 flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.fromPhoto ? <img src={item.fromPhoto} alt="Current" className="h-14 w-14 rounded-lg object-cover opacity-60" /> : null}
          <span aria-hidden>→</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.toPhoto ? <img src={item.toPhoto} alt="New" className="h-14 w-14 rounded-lg object-cover" /> : null}
        </div>
      ) : (
        <p className="mt-0.5">
          <span className="text-muted line-through">{item.from}</span> <span aria-hidden>→</span> <span className="font-semibold">{item.to}</span>
        </p>
      )}
    </li>
  );
}

function AboutCard({ shop, onChange }: CardProps) {
  const [description, setDescription] = useState(shop.description ?? "");
  const [hours, setHours] = useState(shop.openingHours ?? "");
  const [landmark, setLandmark] = useState(shop.landmark ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  async function save() {
    if (description.trim().length < 30) return setErrors({ description: "Tell customers a little more about your business (at least 30 characters)." });
    setBusy(true);
    setErrors({});
    setSaved("");
    const { ok, json } = await send("/api/me/business", "PATCH", { description: description.trim(), opening_hours: hours.trim() || null, landmark: landmark.trim() || null });
    setBusy(false);
    if (!ok || !json.data) return setErrors(errorsFrom(json, "We couldn't save. Please try again."));
    onChange(json.data);
    setSaved("Saved");
  }

  return (
    <Card title="About your business" badge="instant">
      <div>
        <label htmlFor="ed-about" className={labelClass}>
          Description
        </label>
        <textarea
          id="ed-about"
          rows={4}
          value={description}
          maxLength={1000}
          onChange={(e) => setDescription(e.target.value)}
          className={`${fieldClass} h-auto resize-y py-3 leading-relaxed`}
        />
        <FieldError message={errors.description} />
      </div>
      <div>
        <label htmlFor="ed-hours" className={labelClass}>
          Opening hours <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="ed-hours" value={hours} maxLength={120} onChange={(e) => setHours(e.target.value)} placeholder="e.g. Mon–Sat, 8am–7pm" className={fieldClass} />
      </div>
      <div>
        <label htmlFor="ed-landmark" className={labelClass}>
          Landmark <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="ed-landmark" value={landmark} maxLength={120} onChange={(e) => setLandmark(e.target.value)} placeholder="e.g. Opposite First Bank" className={fieldClass} />
      </div>
      <SaveRow busy={busy} saved={saved} error={errors.form ?? errors.opening_hours ?? errors.landmark} onClick={() => void save()} />
    </Card>
  );
}

function PhotosCard({ shop, onChange }: CardProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const waitingFront = shop.pendingChanges?.items.some((i) => i.field === "storefront")
    ? shop.photos.find((p) => p.url === shop.pendingChanges?.items.find((i) => i.field === "storefront")?.toPhoto)?.id
    : undefined;
  const frontWord = shop.categories.length ? "Storefront" : "Workshop";

  async function run(url: string, method: string, body?: FormData | object, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    const { ok, json } = await send(url, method, body);
    setBusy(false);
    if (!ok || !json.data) {
      const e = errorsFrom(json, "Something went wrong. Please try again.");
      return setError(e.form ?? Object.values(e)[0] ?? "");
    }
    onChange(json.data, json.message);
  }

  async function add(list: FileList | null) {
    const picked = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    if (input.current) input.current.value = "";
    if (!picked.length) return;
    // Smaller copies: full-size phone photos are too big to send several at once.
    const files = (await Promise.all(picked.slice(0, MAX_PHOTOS - shop.photos.length).map((f) => shrinkImage(f)))).filter((f) => f.size <= MAX_MB * 1024 * 1024);
    if (!files.length) return;
    const body = new FormData();
    files.forEach((f) => body.append("photos[]", f));
    void run("/api/me/business/photos", "POST", body);
  }

  return (
    <Card title="Photos" hint="Add or remove photos and choose the cover. A new storefront photo is checked by our team." badge="instant">
      <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void add(e.target.files)} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shop.photos.map((p) => (
          <div key={p.id} className="overflow-hidden rounded-2xl border border-line bg-paper">
            <div className="relative aspect-[4/3] bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-1.5 top-1.5 flex flex-wrap gap-1">
                {p.isCover ? <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">Cover</span> : null}
                {p.isStorefront ? <span className="rounded-md bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{frontWord}</span> : null}
                {waitingFront === p.id ? <span className="rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-ink">New {frontWord.toLowerCase()}, waiting</span> : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 px-2.5 py-2 text-xs font-semibold">
              {!p.isCover ? (
                <button type="button" disabled={busy} onClick={() => void run(`/api/me/business/photos/${p.id}/cover`, "POST")} className="underline-offset-4 hover:underline">
                  Make cover
                </button>
              ) : null}
              {!p.isStorefront && waitingFront !== p.id ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const body = new FormData();
                    body.set("storefront_photo_id", String(p.id));
                    void run("/api/me/business/changes", "POST", body, `Make this your ${frontWord.toLowerCase()} photo? Our team checks it first.`);
                  }}
                  className="underline-offset-4 hover:underline"
                >
                  Make {frontWord.toLowerCase()}
                </button>
              ) : null}
              {!p.isStorefront ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(`/api/me/business/photos/${p.id}`, "DELETE", undefined, "Remove this photo?")}
                  className="text-danger-600 underline-offset-4 hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        ))}
        {shop.photos.length < MAX_PHOTOS ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line-strong bg-paper text-sm font-semibold text-ink-3 hover:border-ink/30 disabled:opacity-60"
          >
            {busy ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            )}
            Add photos
          </button>
        ) : null}
      </div>
      <p className="text-xs text-muted">
        {shop.photos.length} of {MAX_PHOTOS}. Keep at least 3.
      </p>
      {error ? <p className="text-sm text-danger-600">{error}</p> : null}
    </Card>
  );
}

function ServicesCard({ shop, onChange }: CardProps) {
  const [svc, setSvc] = useState<ArtisanValue>(() => artisanValue(shop.artisan));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");
  const original = artisanValue(shop.artisan);
  const tradesChanged = svc.trade !== original.trade || svc.extraTrades.join() !== original.extraTrades.join();

  async function save() {
    const e = checkArtisan(svc);
    setErrors(e);
    setSaved("");
    if (Object.keys(e).length) return;
    setBusy(true);
    const { ok, json } = await send("/api/me/business", "PATCH", {
      service_modes: svc.modes,
      travel_km: svc.modes.includes("home") ? svc.travelKm : null,
      years_experience: svc.years.trim() ? Number(svc.years) : null,
    });
    if (!ok || !json.data) {
      setBusy(false);
      return setErrors(errorsFrom(json, "We couldn't save. Please try again."));
    }
    let latest = json.data;
    let message = "Saved";
    if (tradesChanged) {
      const body = new FormData();
      body.set("trade", svc.trade);
      svc.extraTrades.forEach((t) => body.append("extra_trades[]", t));
      const sent = await send("/api/me/business/changes", "POST", body);
      if (!sent.ok || !sent.json.data) {
        setBusy(false);
        onChange(latest);
        return setErrors(errorsFrom(sent.json, "We couldn't send your trades. Please try again."));
      }
      latest = sent.json.data;
      message = "Saved. Your new trades are waiting for our team.";
    }
    setBusy(false);
    onChange(latest);
    setSaved(message);
  }

  return (
    <Card title="Services" hint="How you work, travel distance and experience change straight away. New trades are checked by our team.">
      <ArtisanFields value={svc} onChange={setSvc} errors={errors} />
      <SaveRow busy={busy} saved={saved} error={errors.form} onClick={() => void save()} />
    </Card>
  );
}

function NameCard({ shop, onChange }: CardProps) {
  const [name, setName] = useState(shop.name);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  async function save() {
    if (name.trim().length < 3) return setErrors({ name: "Enter your business name." });
    setBusy(true);
    setErrors({});
    const body = new FormData();
    body.set("name", name.trim());
    const { ok, json } = await send("/api/me/business/changes", "POST", body);
    setBusy(false);
    if (!ok || !json.data) return setErrors(errorsFrom(json, "We couldn't send it. Please try again."));
    onChange(json.data);
    setSaved("Sent for review");
  }

  return (
    <Card title="Business name" hint="Your page link stays the same." badge="checked">
      <div>
        <label htmlFor="ed-name" className={labelClass}>
          Name
        </label>
        <input id="ed-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={fieldClass} />
        <FieldError message={errors.name} />
      </div>
      <SaveRow busy={busy} saved={saved} error={errors.form} label="Send for review" onClick={() => void save()} />
    </Card>
  );
}

function LocationCard({ shop, onChange }: CardProps) {
  const [moving, setMoving] = useState(false);
  const [state, setState] = useState(shop.state ?? "");
  const [city, setCity] = useState(shop.city ?? "");
  const [address, setAddress] = useState(shop.address ?? "");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  function here(then: (p: { lat: number; lng: number }) => void) {
    if (!("geolocation" in navigator)) return setErrors({ pin: "Your browser can't share your location." });
    setBusy(true);
    setErrors({});
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        const p = { lat: Number(pos.coords.latitude.toFixed(7)), lng: Number(pos.coords.longitude.toFixed(7)) };
        if (!inNigeria(p.lat, p.lng)) return setErrors({ pin: "That location isn't in Nigeria." });
        then(p);
      },
      () => {
        setBusy(false);
        setErrors({ pin: "We couldn't get your location. Allow location for this site and try again." });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  /** A small fix to the pin goes straight in (the API refuses big moves). */
  function fixPin() {
    here(async (p) => {
      setBusy(true);
      const { ok, json } = await send("/api/me/business", "PATCH", { latitude: p.lat, longitude: p.lng });
      setBusy(false);
      if (!ok || !json.data) return setErrors({ pin: errorsFrom(json, "We couldn't save the pin.").latitude ?? json.message ?? "We couldn't save the pin." });
      onChange(json.data, "Pin updated.");
    });
  }

  async function sendMove() {
    const e: Errors = {};
    if (!state) e.state = "Choose your state.";
    if (!city) e.city = "Choose your city or area.";
    if (address.trim().length < 5) e.address = "Enter the full address.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = new FormData();
    body.set("state", state);
    body.set("city", city);
    body.set("address", address.trim());
    if (pin) {
      body.set("latitude", String(pin.lat));
      body.set("longitude", String(pin.lng));
    }
    const { ok, json } = await send("/api/me/business/changes", "POST", body);
    setBusy(false);
    if (!ok || !json.data) return setErrors(errorsFrom(json, "We couldn't send it. Please try again."));
    onChange(json.data);
    setSaved("Sent for review");
    setMoving(false);
  }

  const place = [shop.address, shop.city, shop.stateName].filter(Boolean).join(", ");

  return (
    <Card title="Location">
      <div className="text-sm">
        <p className="font-semibold">{place}</p>
        {shop.latitude && shop.longitude ? (
          <a href={mapsLink(shop.latitude, shop.longitude)} target="_blank" rel="noopener noreferrer" className="text-muted underline underline-offset-4">
            See your pin in Google Maps
          </a>
        ) : (
          <p className="text-muted">No pin on the map yet.</p>
        )}
      </div>

      {!moving ? (
        <div className="flex flex-wrap gap-2">
          {shop.latitude ? (
            <button type="button" disabled={busy} onClick={fixPin} className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold disabled:opacity-60">
              {busy ? "Finding you…" : "I'm at my place: fix the pin"}
            </button>
          ) : null}
          <button type="button" onClick={() => setMoving(true)} className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold">
            We moved: change address
          </button>
          {saved ? <span className="self-center text-sm font-semibold text-brand-700">{saved}</span> : null}
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-line bg-paper p-4">
          <p className="text-xs font-semibold text-amber-900">A new address is checked by our team.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FilterSelect
                label="State"
                name="state"
                placeholder="Choose state"
                value={state}
                onChange={(v) => {
                  setState(v);
                  setCity("");
                }}
                options={states.map((s) => ({ id: s.slug, label: s.name }))}
              />
              <FieldError message={errors.state} />
            </div>
            <div>
              <TownPicker state={state} value={city} onChange={setCity} />
              <FieldError message={errors.city} />
            </div>
          </div>
          <div>
            <label htmlFor="ed-address" className={labelClass}>
              New address
            </label>
            <input id="ed-address" value={address} maxLength={200} onChange={(e) => setAddress(e.target.value)} className={fieldClass} />
            <FieldError message={errors.address} />
          </div>
          <div className="text-sm">
            {pin ? (
              <p className="font-semibold text-brand-700">New place pinned</p>
            ) : (
              <button type="button" disabled={busy} onClick={() => here(setPin)} className="font-semibold underline underline-offset-4">
                {busy ? "Finding you…" : "I'm at the new place: pin it (optional)"}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void sendMove()} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-60">
              Send for review
            </button>
            <button type="button" onClick={() => setMoving(false)} className="inline-flex h-11 items-center rounded-[10px] px-3 text-sm font-semibold text-muted hover:text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
      {errors.pin ? <p className="text-sm text-danger-600">{errors.pin}</p> : null}
      {errors.form ? <p className="text-sm text-danger-600">{errors.form}</p> : null}
    </Card>
  );
}

function CacCard({ shop, onChange }: CardProps) {
  const [number, setNumber] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  async function submit(remove = false) {
    if (!remove) {
      const e: Errors = {};
      if (!number.trim()) e.cac_number = "Enter your CAC number.";
      if (!file) e.cac_document = "Add a photo or PDF of your CAC certificate.";
      setErrors(e);
      if (Object.keys(e).length) return;
    } else if (!window.confirm("Remove your CAC details? The CAC badge goes once our team confirms.")) return;
    setBusy(true);
    const body = new FormData();
    if (remove) body.set("cac_remove", "1");
    else {
      body.set("cac_number", number.trim());
      body.set("cac_document", file as File);
    }
    const { ok, json } = await send("/api/me/business/changes", "POST", body);
    setBusy(false);
    if (!ok || !json.data) return setErrors(errorsFrom(json, "We couldn't send it. Please try again."));
    onChange(json.data);
    setSaved("Sent for review");
    setOpen(false);
  }

  return (
    <Card title="CAC registration" hint="Registered businesses get a 'CAC registered' badge once we've checked the certificate." badge="checked">
      <p className="text-sm">
        {shop.cacNumber ? (
          <>
            <span className="font-semibold">{shop.cacNumber}</span>
            <span className="text-muted">{shop.cacVerified ? " · badge given" : " · not checked yet"}</span>
          </>
        ) : (
          <span className="text-muted">No CAC details.</span>
        )}
      </p>
      {open ? (
        <div className="space-y-4">
          <div>
            <label htmlFor="ed-cac" className={labelClass}>
              CAC number
            </label>
            <input id="ed-cac" value={number} maxLength={20} onChange={(e) => setNumber(e.target.value)} placeholder="e.g. RC 1234567 or BN 1234567" className={fieldClass} />
            <FieldError message={errors.cac_number} />
          </div>
          <div>
            <p className={labelClass}>Certificate (photo or PDF)</p>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm file:mr-3 file:h-10 file:rounded-[10px] file:border-0 file:bg-ink file:px-4 file:text-sm file:font-semibold file:text-white"
            />
            <p className="mt-1.5 text-xs text-muted">Only our team can see this document.</p>
            <FieldError message={errors.cac_document} />
          </div>
          <SaveRow busy={busy} saved="" error={errors.form} label="Send for review" onClick={() => void submit()} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold">
            {shop.cacNumber ? "Change CAC details" : "Add CAC details"}
          </button>
          {shop.cacNumber ? (
            <button type="button" disabled={busy} onClick={() => void submit(true)} className="text-sm font-semibold text-danger-600 underline-offset-4 hover:underline">
              Remove
            </button>
          ) : null}
          {saved ? <span className="text-sm font-semibold text-brand-700">{saved}</span> : null}
        </div>
      )}
    </Card>
  );
}
