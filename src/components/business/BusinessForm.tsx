"use client";

import { useRef, useState } from "react";
import { ChoiceChip, FieldError } from "@/components/sell/Fields";
import { fieldClass, labelClass } from "@/components/sell/types";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { mapsLink, type MyShop } from "@/lib/business";
import { rootCategories } from "@/lib/mock/categories";
import { states } from "@/lib/mock/locations";
import { cn } from "@/lib/utils";

const MIN_PHOTOS = 3;
const MAX_PHOTOS = 10;
const MAX_MB = 10;

type Photo = { id: string; file: File; url: string };
type Errors = Partial<Record<string, string>>;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
      <h2 className="text-lg font-extrabold tracking-[-0.01em]">{title}</h2>
      {hint ? <p className="mt-0.5 text-sm text-muted">{hint}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/**
 * Apply for a business account: details, shop photos (cover + storefront), address and a pin,
 * and optional CAC details. After a rejection it opens with their previous answers.
 */
export function BusinessForm({ previous, onDone }: { previous: MyShop | null; onDone: () => void }) {
  const [name, setName] = useState(previous?.name ?? "");
  const [description, setDescription] = useState(previous?.description ?? "");
  const [categories, setCategories] = useState<string[]>(previous?.categories ?? []);
  const [state, setState] = useState(previous?.state ?? "");
  const [city, setCity] = useState(previous?.city ?? "");
  const [address, setAddress] = useState(previous?.address ?? "");
  const [landmark, setLandmark] = useState(previous?.landmark ?? "");
  const [hours, setHours] = useState(previous?.openingHours ?? "");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    previous?.latitude && previous?.longitude ? { lat: previous.latitude, lng: previous.longitude } : null,
  );
  const [pinning, setPinning] = useState(false);
  const [pinError, setPinError] = useState("");
  const [showCac, setShowCac] = useState(Boolean(previous?.cacNumber));
  const [cacNumber, setCacNumber] = useState(previous?.cacNumber ?? "");
  const [cacFile, setCacFile] = useState<File | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [cover, setCover] = useState<string | null>(null);
  const [storefront, setStorefront] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  const cities = states.find((s) => s.slug === state)?.cities ?? [];

  function addPhotos(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") && f.size <= MAX_MB * 1024 * 1024);
    const room = MAX_PHOTOS - photos.length;
    const added = files.slice(0, room).map((file) => ({ id: `${file.name}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file) }));
    const next = [...photos, ...added];
    setPhotos(next);
    // Sensible starting choices: first photo is the storefront, second is the cover.
    if (!storefront && next[0]) setStorefront(next[0].id);
    if (!cover && next[0]) setCover((next[1] ?? next[0]).id);
    setErrors((e) => ({ ...e, photos: undefined }));
    if (photoInput.current) photoInput.current.value = "";
  }

  function removePhoto(id: string) {
    const p = photos.find((x) => x.id === id);
    if (p) URL.revokeObjectURL(p.url);
    const next = photos.filter((x) => x.id !== id);
    setPhotos(next);
    if (cover === id) setCover(next[0]?.id ?? null);
    if (storefront === id) setStorefront(next[0]?.id ?? null);
  }

  function pinShop() {
    if (!("geolocation" in navigator)) {
      setPinError("Your browser can't share your location. You can skip this; your address is enough.");
      return;
    }
    setPinning(true);
    setPinError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin({ lat: Number(pos.coords.latitude.toFixed(7)), lng: Number(pos.coords.longitude.toFixed(7)) });
        setPinning(false);
      },
      (err) => {
        setPinning(false);
        setPinError(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked for this site. Allow it in your browser settings, or skip this step."
            : "We couldn't get your location. Step outside or near a window and try again.",
        );
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  function check(): Errors {
    const e: Errors = {};
    if (name.trim().length < 3) e.name = "Enter your business name.";
    if (description.trim().length < 30) e.description = "Tell buyers a little more about your business (at least 30 characters).";
    if (!categories.length) e.categories = "Pick what your business mainly sells.";
    if (!state) e.state = "Choose your state.";
    if (!city) e.city = "Choose your city or area.";
    if (address.trim().length < 5) e.address = "Enter your shop address.";
    if (photos.length < MIN_PHOTOS) e.photos = `Add at least ${MIN_PHOTOS} photos of your shop, including the storefront.`;
    if (showCac && cacNumber.trim() && !cacFile && !previous?.hasCacDocument) e.cac_document = "Add a photo or PDF of your CAC certificate.";
    return e;
  }

  async function submit() {
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) {
      document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const data = new FormData();
    data.set("name", name.trim());
    data.set("description", description.trim());
    categories.forEach((c) => data.append("categories[]", c));
    data.set("state", state);
    data.set("city", city);
    data.set("address", address.trim());
    if (landmark.trim()) data.set("landmark", landmark.trim());
    if (hours.trim()) data.set("opening_hours", hours.trim());
    if (pin) {
      data.set("latitude", String(pin.lat));
      data.set("longitude", String(pin.lng));
    }
    if (showCac && cacNumber.trim()) {
      data.set("cac_number", cacNumber.trim());
      if (cacFile) data.set("cac_document", cacFile);
    }
    photos.forEach((p) => data.append("photos[]", p.file));
    data.set("cover", String(Math.max(0, photos.findIndex((p) => p.id === cover))));
    data.set("storefront", String(Math.max(0, photos.findIndex((p) => p.id === storefront))));

    setSending(true);
    try {
      const res = await fetch("/api/me/business", { method: "POST", body: data, headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
      if (!res.ok) {
        const next: Errors = {};
        for (const [k, v] of Object.entries(body.errors ?? {})) next[k.split(".")[0]] = v[0];
        if (!Object.keys(next).length) next.form = body.message ?? "We couldn't send your request. Please try again.";
        setErrors(next);
        return;
      }
      onDone();
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  }

  const err = (k: string) => (errors[k] ? { "data-error": "true" } : {});

  return (
    <div className="space-y-5">
      <Section title="About your business" hint="This is what buyers see on your business page.">
        <div {...err("name")}>
          <label htmlFor="biz-name" className={labelClass}>
            Business name
          </label>
          <input id="biz-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mama Tee Fabrics" className={fieldClass} />
          <FieldError message={errors.name} />
        </div>

        <div {...err("description")}>
          <label htmlFor="biz-about" className={labelClass}>
            What do you sell?
          </label>
          <textarea
            id="biz-about"
            rows={4}
            value={description}
            maxLength={1000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Quality Ankara, lace and aso-oke at good prices. We also sew to order and deliver within Akure."
            className={`${fieldClass} h-auto resize-y py-3 leading-relaxed`}
          />
          <FieldError message={errors.description} />
        </div>

        <div {...err("categories")}>
          <p className={labelClass}>Main categories (up to 3)</p>
          <div className="flex flex-wrap gap-2">
            {rootCategories.map((c) => {
              const on = categories.includes(c.slug);
              return (
                <ChoiceChip
                  key={c.slug}
                  active={on}
                  onClick={() => setCategories(on ? categories.filter((x) => x !== c.slug) : categories.length < 3 ? [...categories, c.slug] : categories)}
                >
                  {c.name}
                </ChoiceChip>
              );
            })}
          </div>
          <FieldError message={errors.categories} />
        </div>

        <div>
          <label htmlFor="biz-hours" className={labelClass}>
            Opening hours <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="biz-hours" value={hours} maxLength={120} onChange={(e) => setHours(e.target.value)} placeholder="e.g. Mon–Sat, 8am–7pm" className={fieldClass} />
        </div>
      </Section>

      <Section
        title="Photos of your shop"
        hint={`Add ${MIN_PHOTOS} to ${MAX_PHOTOS} real photos: the front of the shop (storefront), inside, and your goods. Tap a photo to choose the cover and the storefront.`}
      >
        <div {...err("photos")}>
          <input ref={photoInput} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.map((p) => (
              <div key={p.id} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-x-1 top-1 flex flex-wrap gap-1">
                  {cover === p.id ? <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">Cover</span> : null}
                  {storefront === p.id ? <span className="rounded-md bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">Storefront</span> : null}
                </div>
                <div className="absolute inset-x-1 bottom-1 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCover(p.id)}
                    className={cn("flex-1 rounded-md px-1 py-1 text-[10px] font-semibold", cover === p.id ? "bg-ink text-white" : "bg-card/90 text-ink")}
                  >
                    Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => setStorefront(p.id)}
                    className={cn("flex-1 rounded-md px-1 py-1 text-[10px] font-semibold", storefront === p.id ? "bg-brand-500 text-white" : "bg-card/90 text-ink")}
                  >
                    Front
                  </button>
                </div>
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
            {photos.length < MAX_PHOTOS ? (
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong bg-paper text-sm font-semibold text-ink-3 hover:border-ink/30"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add photos
              </button>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-muted">
            {photos.length} of {MAX_PHOTOS} added{photos.length < MIN_PHOTOS ? `, ${MIN_PHOTOS - photos.length} more needed` : ""}.{" "}
            {previous ? "Please add your photos again." : ""}
          </p>
          <FieldError message={errors.photos ?? errors.cover ?? errors.storefront} />
        </div>
      </Section>

      <Section title="Where is your shop?" hint="Buyers use this to find you.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div {...err("state")}>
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
          <div {...err("city")}>
            <FilterSelect
              label="City / area"
              name="city"
              placeholder={state ? "Choose city" : "Choose a state first"}
              value={city}
              onChange={setCity}
              options={cities.map((c) => ({ id: c, label: c }))}
              isDisabled={!state}
            />
            <FieldError message={errors.city} />
          </div>
        </div>

        <div {...err("address")}>
          <label htmlFor="biz-address" className={labelClass}>
            Shop address
          </label>
          <input id="biz-address" value={address} maxLength={200} onChange={(e) => setAddress(e.target.value)} placeholder="e.g. 12 Oba Adesida Road" className={fieldClass} />
          <FieldError message={errors.address} />
        </div>

        <div>
          <label htmlFor="biz-landmark" className={labelClass}>
            Landmark <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="biz-landmark" value={landmark} maxLength={120} onChange={(e) => setLandmark(e.target.value)} placeholder="e.g. Opposite First Bank" className={fieldClass} />
        </div>

        <div className="rounded-2xl border border-line bg-paper p-4">
          <p className="text-sm font-bold">Pin your shop on the map</p>
          <p className="mt-0.5 text-xs text-muted">Do this while you&apos;re standing in your shop, so buyers get directions straight to your door.</p>
          {pin ? (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="font-semibold text-brand-700">Pinned</span>
              <a href={mapsLink(pin.lat, pin.lng)} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                Check it in Google Maps
              </a>
              <button type="button" onClick={() => setPin(null)} className="text-muted underline underline-offset-4">
                Remove pin
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={pinShop}
              disabled={pinning}
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {pinning ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
              {pinning ? "Finding you…" : "I'm at my shop: pin it"}
            </button>
          )}
          {pinError ? <p className="mt-2 text-xs text-danger-600">{pinError}</p> : null}
        </div>
      </Section>

      <Section title="CAC registration" hint="Optional. Registered businesses get a 'CAC registered' badge once we've checked the certificate.">
        {!showCac ? (
          <button type="button" onClick={() => setShowCac(true)} className="text-sm font-semibold underline underline-offset-4">
            Add CAC details
          </button>
        ) : (
          <>
            <div {...err("cac_number")}>
              <label htmlFor="biz-cac" className={labelClass}>
                CAC number
              </label>
              <input id="biz-cac" value={cacNumber} maxLength={20} onChange={(e) => setCacNumber(e.target.value)} placeholder="e.g. RC 1234567 or BN 1234567" className={fieldClass} />
              <FieldError message={errors.cac_number} />
            </div>
            <div {...err("cac_document")}>
              <p className={labelClass}>Certificate (photo or PDF)</p>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setCacFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-3 file:h-10 file:rounded-[10px] file:border-0 file:bg-ink file:px-4 file:text-sm file:font-semibold file:text-white"
              />
              <p className="mt-1.5 text-xs text-muted">Only our team can see this document.{previous?.hasCacDocument && !cacFile ? " Your earlier upload will be kept." : ""}</p>
              <FieldError message={errors.cac_document} />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCac(false);
                setCacNumber("");
                setCacFile(null);
              }}
              className="text-sm text-muted underline underline-offset-4"
            >
              Skip CAC
            </button>
          </>
        )}
      </Section>

      {errors.form ? (
        <p role="alert" className="rounded-2xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger-600">
          {errors.form}
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => void submit()}
        disabled={sending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-60"
      >
        {sending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
        {sending ? "Sending…" : previous ? "Send again for review" : "Send for review"}
      </button>
      <p className="text-center text-xs text-muted">Our team checks every business by hand, usually within 1–2 working days.</p>
    </div>
  );
}
