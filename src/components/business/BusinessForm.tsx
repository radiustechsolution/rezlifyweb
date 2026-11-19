"use client";

import { useRef, useState } from "react";
import { ChoiceChip, FieldError } from "@/components/sell/Fields";
import { fieldClass, labelClass } from "@/components/sell/types";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { TownPicker } from "@/components/ui/TownPicker";
import {
  inNigeria,
  mapsLink,
  parseLocation,
  type BusinessKind,
  type MyShop,
} from "@/lib/business";
import { rootCategories } from "@/lib/mock/categories";
import { states } from "@/lib/mock/locations";
import {
  findTrade,
  MAX_EXTRA_TRADES,
  serviceModes,
  tradeGroups,
  travelChoices,
  type ServiceMode,
} from "@/lib/trades";
import { cn } from "@/lib/utils";

const MIN_PHOTOS = 3;
const MAX_PHOTOS = 10;
const MAX_MB = 10;

type Photo = { id: string; file: File; url: string };
type Errors = Partial<Record<string, string>>;

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
      <h2 className="text-lg font-extrabold tracking-[-0.01em]">{title}</h2>
      {hint ? <p className="mt-0.5 text-sm text-muted">{hint}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** Big "shop or artisan" choice at the start. */
function KindCard({
  active,
  title,
  hint,
  onClick,
}: {
  active: boolean;
  title: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors",
        active
          ? "border-ink bg-ink text-white"
          : "border-line-strong bg-card hover:border-ink/30",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
          active ? "border-white" : "border-line-strong",
        )}
      >
        {active ? <span className="h-2.5 w-2.5 rounded-full bg-white" /> : null}
      </span>
      <span>
        <span className="block text-[15px] font-bold">{title}</span>
        <span
          className={cn(
            "mt-0.5 block text-sm",
            active ? "text-white/75" : "text-muted",
          )}
        >
          {hint}
        </span>
      </span>
    </button>
  );
}

/** Trade options for the select, grouped (Beauty and grooming → Barber…), leaving out ones already picked. */
const tradeOptions = (skip: string[]) =>
  tradeGroups
    .map((g) => ({
      label: g.name,
      options: g.trades
        .filter((t) => !skip.includes(t.slug))
        .map((t) => ({ id: t.slug, label: t.name })),
    }))
    .filter((g) => g.options.length);

/**
 * Apply for a business account. First: a shop (sells items) or an artisan (offers a service).
 * Then details (categories for shops; trade, how they work and how far they travel for artisans),
 * photos (cover + storefront/workshop), address and a pin, and optional CAC details.
 * After a rejection it opens with their previous answers.
 */
export function BusinessForm({
  previous,
  initialKind,
  onDone,
}: {
  previous: MyShop | null;
  /** Start with this kind picked (e.g. from "Become an artisan"). */
  initialKind?: BusinessKind;
  onDone: () => void;
}) {
  const [name, setName] = useState(previous?.name ?? "");
  const [description, setDescription] = useState(previous?.description ?? "");
  const [categories, setCategories] = useState<string[]>(
    previous?.categories ?? [],
  );
  const [kind, setKind] = useState<BusinessKind | "">(previous?.kind ?? initialKind ?? "");
  const [trade, setTrade] = useState(previous?.artisan?.trade?.slug ?? "");
  const [extraTrades, setExtraTrades] = useState<string[]>(
    previous?.artisan?.extraTrades.map((t) => t.slug) ?? [],
  );
  const [modes, setModes] = useState<ServiceMode[]>(
    previous?.artisan?.modes ?? [],
  );
  const [modesTouched, setModesTouched] = useState(Boolean(previous?.artisan));
  const [travelKm, setTravelKm] = useState<number | null>(
    previous?.artisan?.travelKm ?? null,
  );
  const [years, setYears] = useState(
    previous?.artisan?.yearsExperience != null
      ? String(previous.artisan.yearsExperience)
      : "",
  );
  const [state, setState] = useState(previous?.state ?? "");
  const [city, setCity] = useState(previous?.city ?? "");
  const [address, setAddress] = useState(previous?.address ?? "");
  const [landmark, setLandmark] = useState(previous?.landmark ?? "");
  const [hours, setHours] = useState(previous?.openingHours ?? "");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    previous?.latitude && previous?.longitude
      ? { lat: previous.latitude, lng: previous.longitude }
      : null,
  );
  const [pinning, setPinning] = useState(false);
  const [pinError, setPinError] = useState("");
  const [pinAccuracy, setPinAccuracy] = useState<number | null>(null);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const pinRequest = useRef(0);
  const [showCac, setShowCac] = useState(Boolean(previous?.cacNumber));
  const [cacNumber, setCacNumber] = useState(previous?.cacNumber ?? "");
  const [cacFile, setCacFile] = useState<File | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [cover, setCover] = useState<string | null>(null);
  const [storefront, setStorefront] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const topRef = useRef<HTMLDivElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const artisan = kind === "artisan";
  // Words that change with the kind of business.
  const place = artisan ? "workshop" : "shop";
  const frontLabel = artisan ? "Workshop" : "Storefront";

  function pickTrade(slug: string) {
    setTrade(slug);
    setExtraTrades((list) => list.filter((t) => t !== slug));
    // Until they choose for themselves, tick the ways this trade usually works.
    const found = findTrade(slug);
    if (found && !modesTouched) setModes(found.modes);
  }

  function toggleMode(mode: ServiceMode) {
    setModesTouched(true);
    setModes((list) =>
      list.includes(mode) ? list.filter((m) => m !== mode) : [...list, mode],
    );
  }

  function addPhotos(list: FileList | null) {
    const files = Array.from(list ?? []).filter(
      (f) => f.type.startsWith("image/") && f.size <= MAX_MB * 1024 * 1024,
    );
    const room = MAX_PHOTOS - photos.length;
    const added = files
      .slice(0, room)
      .map((file) => ({
        id: `${file.name}-${Math.random().toString(36).slice(2)}`,
        file,
        url: URL.createObjectURL(file),
      }));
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
      setPinError(
        "Your browser can't share your location. Paste your shop's Google Maps location instead.",
      );
      return;
    }
    const id = ++pinRequest.current;
    setPinning(true);
    setPinError("");

    const done = (pos: GeolocationPosition) => {
      if (id !== pinRequest.current) return; // an older request finishing late
      const lat = Number(pos.coords.latitude.toFixed(7));
      const lng = Number(pos.coords.longitude.toFixed(7));
      setPinning(false);
      if (!inNigeria(lat, lng)) {
        setPinError(
          "That location isn't in Nigeria. Paste your shop's Google Maps location instead.",
        );
        return;
      }
      setPin({ lat, lng });
      setPinAccuracy(Math.round(pos.coords.accuracy));
      setPinError("");
    };
    const failed = (err: GeolocationPositionError) => {
      if (id !== pinRequest.current) return;
      setPinning(false);
      setPinError(
        err.code === err.PERMISSION_DENIED
          ? "Location is blocked for this site. Allow it in your browser settings, or paste your shop's Google Maps location."
          : "We couldn't get your location. Try again near a window, or paste your shop's Google Maps location.",
      );
    };

    // Try the precise reading first. Laptops have no GPS and often time out,
    // so fall back to a quicker, rougher reading before giving up.
    navigator.geolocation.getCurrentPosition(
      done,
      (err) => {
        if (id !== pinRequest.current) return;
        if (err.code === err.PERMISSION_DENIED) return failed(err);
        navigator.geolocation.getCurrentPosition(done, failed, {
          enableHighAccuracy: false,
          timeout: 15000,
          maximumAge: 60000,
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  function usePasted() {
    const place = parseLocation(pasted);
    if (!place) {
      setPinError(
        /goo\.gl|maps\.app/i.test(pasted)
          ? "Short links can't be read. In Google Maps, tap your shop's pin and copy the numbers (like 7.255235, 5.216691)."
          : "We couldn't read that. Copy the numbers from Google Maps, like 7.255235, 5.216691.",
      );
      return;
    }
    if (!inNigeria(place.lat, place.lng)) {
      setPinError(
        "That location isn't in Nigeria. Check the numbers and try again.",
      );
      return;
    }
    pinRequest.current++;
    setPin(place);
    setPinAccuracy(null);
    setPinError("");
    setPasting(false);
    setPasted("");
  }

  function removePin() {
    pinRequest.current++;
    setPin(null);
    setPinAccuracy(null);
    setPinError("");
  }

  /** Problems on one step (0 About, 1 Photos, 2 Location, 3 CAC + review). */
  function check(which: number): Errors {
    const e: Errors = {};
    if (which === 0) {
      if (!kind) e.kind = "Choose whether you sell items or offer a service.";
      if (name.trim().length < 3) e.name = "Enter your business name.";
      if (description.trim().length < 30)
        e.description =
          "Tell customers a little more about your business (at least 30 characters).";
      if (kind === "shop" && !categories.length)
        e.categories = "Pick what your business mainly sells.";
      if (artisan) {
        if (!trade) e.trade = "Pick your main trade, e.g. Barber or Tailor.";
        if (!modes.length)
          e.service_modes = "Choose how you work with customers.";
        if (modes.includes("home") && !travelKm)
          e.travel_km = "Choose how far you can travel to customers.";
        if (years.trim() && !/^\d{1,2}$/.test(years.trim()))
          e.years_experience =
            "Enter your years of experience as a number, e.g. 5.";
      }
    }
    if (which === 1 && photos.length < MIN_PHOTOS) {
      e.photos = artisan
        ? `Add at least ${MIN_PHOTOS} photos: your workshop or you at work, and work you've done.`
        : `Add at least ${MIN_PHOTOS} photos of your shop, including the storefront.`;
    }
    if (which === 2) {
      if (!state) e.state = "Choose your state.";
      if (!city) e.city = "Choose your city or area.";
      if (address.trim().length < 5) e.address = `Enter your ${place} address.`;
    }
    if (
      which === 3 &&
      showCac &&
      cacNumber.trim() &&
      !cacFile &&
      !previous?.hasCacDocument
    )
      e.cac_document = "Add a photo or PDF of your CAC certificate.";
    return e;
  }

  function goTo(next: number) {
    setDirection(next > step ? "forward" : "back");
    setStep(next);
    setErrors({});
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function next() {
    const e = check(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    goTo(step + 1);
  }

  /** Which step a server error belongs to, so we can take them back there. */
  function stepFor(key: string): number {
    if (
      [
        "kind",
        "name",
        "description",
        "categories",
        "opening_hours",
        "trade",
        "extra_trades",
        "service_modes",
        "travel_km",
        "years_experience",
      ].includes(key)
    )
      return 0;
    if (["photos", "cover", "storefront"].includes(key)) return 1;
    if (
      [
        "state",
        "city",
        "address",
        "landmark",
        "latitude",
        "longitude",
      ].includes(key)
    )
      return 2;
    return 3;
  }

  async function submit() {
    for (let i = 0; i <= 3; i++) {
      const e = check(i);
      if (Object.keys(e).length) {
        goTo(i);
        setErrors(e);
        return;
      }
    }

    const data = new FormData();
    data.set("kind", kind);
    data.set("name", name.trim());
    data.set("description", description.trim());
    if (artisan) {
      data.set("trade", trade);
      extraTrades.forEach((t) => data.append("extra_trades[]", t));
      modes.forEach((m) => data.append("service_modes[]", m));
      if (modes.includes("home") && travelKm)
        data.set("travel_km", String(travelKm));
      if (years.trim()) data.set("years_experience", years.trim());
    } else {
      categories.forEach((c) => data.append("categories[]", c));
    }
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
    data.set(
      "cover",
      String(
        Math.max(
          0,
          photos.findIndex((p) => p.id === cover),
        ),
      ),
    );
    data.set(
      "storefront",
      String(
        Math.max(
          0,
          photos.findIndex((p) => p.id === storefront),
        ),
      ),
    );

    setSending(true);
    try {
      const res = await fetch("/api/me/business", {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Record<string, string[]>;
      };
      if (!res.ok) {
        const next: Errors = {};
        for (const [k, v] of Object.entries(body.errors ?? {}))
          next[k.split(".")[0]] = v[0];
        if (!Object.keys(next).length)
          next.form =
            body.message ?? "We couldn't send your request. Please try again.";
        const first = Object.keys(next).find((k) => k !== "form");
        if (first) goTo(stepFor(first));
        setErrors(next);
        return;
      }
      onDone();
    } catch {
      setErrors({
        form: "We couldn't reach the server. Check your connection and try again.",
      });
    } finally {
      setSending(false);
    }
  }

  const err = (k: string) => (errors[k] ? { "data-error": "true" } : {});
  const STEPS = ["About", "Photos", "Location", "Finish"];
  const last = step === STEPS.length - 1;
  const coverUrl = photos.find((p) => p.id === cover)?.url ?? photos[0]?.url;

  return (
    <div ref={topRef} className="scroll-mt-24">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm">
          <p className="font-semibold">
            Step {step + 1} of {STEPS.length} ·{" "}
            <span className="text-muted">{STEPS[step]}</span>
          </p>
          <p className="text-xs text-subtle">
            {Math.round(((step + 1) / STEPS.length) * 100)}%
          </p>
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-1.5">
          {STEPS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                aria-label={`Go to ${label}`}
                disabled={i > step}
                onClick={() => goTo(i)}
                className={cn(
                  "h-1.5 w-full rounded-full transition-colors duration-500",
                  i <= step ? "bg-brand-500" : "bg-line",
                )}
              />
              <span
                className={cn(
                  "mt-2 hidden text-xs sm:block",
                  i === step ? "font-semibold text-ink" : "text-subtle",
                )}
              >
                {label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* The current step slides in */}
      <div
        key={step}
        className="space-y-5"
        style={{
          animation: `${direction === "forward" ? "slide-from-right" : "slide-from-left"} 0.4s cubic-bezier(0.22, 1, 0.36, 1) both`,
        }}
      >
        {step === 0 ? (
          <>
            <Section
              title="What kind of business is it?"
              hint="This decides what customers see on your page."
            >
              <div {...err("kind")} className="grid gap-3 sm:grid-cols-2">
                <KindCard
                  active={kind === "shop"}
                  title="A shop"
                  hint="I sell items: fabrics, phones, food, furniture…"
                  onClick={() => setKind("shop")}
                />
                <KindCard
                  active={kind === "artisan"}
                  title="An artisan or service"
                  hint="I do work for people: barber, tailor, plumber, makeup, mechanic…"
                  onClick={() => setKind("artisan")}
                />
              </div>
              <FieldError message={errors.kind} />
            </Section>

            {kind ? (
              <Section
                title="About your business"
                hint="This is what customers see on your business page."
              >
                <div {...err("name")}>
                  <label htmlFor="biz-name" className={labelClass}>
                    Business name
                  </label>
                  <input
                    id="biz-name"
                    value={name}
                    maxLength={80}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      artisan ? "e.g. Babs Cuts" : "e.g. Mama Tee Fabrics"
                    }
                    className={fieldClass}
                  />
                  <FieldError message={errors.name} />
                </div>

                <div {...err("description")}>
                  <label htmlFor="biz-about" className={labelClass}>
                    {artisan ? "What do you do?" : "What do you sell?"}
                  </label>
                  <textarea
                    id="biz-about"
                    rows={4}
                    value={description}
                    maxLength={1000}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      artisan
                        ? "e.g. Clean fades, beards and kids' cuts. I also do home service for events and busy people."
                        : "e.g. Quality Ankara, lace and aso-oke at good prices. We also sew to order and deliver within Akure."
                    }
                    className={`${fieldClass} h-auto resize-y py-3 leading-relaxed`}
                  />
                  <FieldError message={errors.description} />
                </div>

                {artisan ? (
                  <>
                    <div {...err("trade")}>
                      <FilterSelect
                        label="Your main trade"
                        name="trade"
                        placeholder="Choose your trade"
                        value={trade}
                        onChange={pickTrade}
                        groups={tradeOptions([])}
                        clearable={false}
                      />
                      <FieldError message={errors.trade} />
                    </div>

                    {trade ? (
                      <div {...err("extra_trades")}>
                        <p className={labelClass}>
                          Other trades you do{" "}
                          <span className="font-normal text-muted">
                            (optional, up to {MAX_EXTRA_TRADES})
                          </span>
                        </p>
                        {extraTrades.length ? (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {extraTrades.map((slug) => (
                              <ChoiceChip
                                key={slug}
                                active
                                onClick={() =>
                                  setExtraTrades((list) =>
                                    list.filter((t) => t !== slug),
                                  )
                                }
                              >
                                {findTrade(slug)?.name ?? slug}
                                <span aria-hidden className="ml-1.5 opacity-70">
                                  ×
                                </span>
                                <span className="sr-only"> (remove)</span>
                              </ChoiceChip>
                            ))}
                          </div>
                        ) : null}
                        {extraTrades.length < MAX_EXTRA_TRADES ? (
                          <FilterSelect
                            label="Add another trade"
                            hideLabel
                            name="extra_trade"
                            placeholder="Add another trade"
                            value=""
                            onChange={(slug) =>
                              slug &&
                              setExtraTrades((list) =>
                                list.includes(slug) ? list : [...list, slug],
                              )
                            }
                            groups={tradeOptions([trade, ...extraTrades])}
                            clearable={false}
                          />
                        ) : null}
                        <FieldError message={errors.extra_trades} />
                      </div>
                    ) : null}

                    <div {...err("service_modes")}>
                      <p className={labelClass}>
                        How do you work with customers?
                      </p>
                      <div className="grid gap-2">
                        {serviceModes.map((m) => {
                          const on = modes.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() => toggleMode(m.id)}
                              className={cn(
                                "flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                                on
                                  ? "border-ink bg-sand"
                                  : "border-line-strong bg-card hover:border-ink/30",
                              )}
                            >
                              <span
                                className={cn(
                                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2",
                                  on
                                    ? "border-ink bg-ink text-white"
                                    : "border-line-strong",
                                )}
                              >
                                {on ? (
                                  <svg
                                    viewBox="0 0 16 16"
                                    className="h-3 w-3"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden
                                  >
                                    <path d="m3.5 8.5 3 3 6-7" />
                                  </svg>
                                ) : null}
                              </span>
                              <span>
                                <span className="block text-sm font-semibold">
                                  {m.label}
                                </span>
                                <span className="block text-xs text-muted">
                                  {m.hint}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <FieldError message={errors.service_modes} />
                    </div>

                    {modes.includes("home") ? (
                      <div {...err("travel_km")}>
                        <p className={labelClass}>
                          How far can you travel to customers?
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {travelChoices.map((km) => (
                            <ChoiceChip
                              key={km}
                              active={travelKm === km}
                              onClick={() => setTravelKm(km)}
                            >
                              Up to {km} km
                            </ChoiceChip>
                          ))}
                        </div>
                        <p className="mt-1.5 text-xs text-muted">
                          Customers further away than this won&apos;t see you
                          for home service.
                        </p>
                        <FieldError message={errors.travel_km} />
                      </div>
                    ) : null}

                    <div {...err("years_experience")}>
                      <label htmlFor="biz-years" className={labelClass}>
                        Years of experience{" "}
                        <span className="font-normal text-muted">
                          (optional)
                        </span>
                      </label>
                      <input
                        id="biz-years"
                        value={years}
                        onChange={(e) =>
                          setYears(
                            e.target.value.replace(/\D/g, "").slice(0, 2),
                          )
                        }
                        inputMode="numeric"
                        placeholder="e.g. 5"
                        className={cn(fieldClass, "max-w-[10rem]")}
                      />
                      <FieldError message={errors.years_experience} />
                    </div>
                  </>
                ) : (
                  <div {...err("categories")}>
                    <p className={labelClass}>Main categories (up to 3)</p>
                    <div className="flex flex-wrap gap-2">
                      {rootCategories.map((c) => {
                        const on = categories.includes(c.slug);
                        return (
                          <ChoiceChip
                            key={c.slug}
                            active={on}
                            onClick={() =>
                              setCategories(
                                on
                                  ? categories.filter((x) => x !== c.slug)
                                  : categories.length < 3
                                    ? [...categories, c.slug]
                                    : categories,
                              )
                            }
                          >
                            {c.name}
                          </ChoiceChip>
                        );
                      })}
                    </div>
                    <FieldError message={errors.categories} />
                  </div>
                )}

                <div>
                  <label htmlFor="biz-hours" className={labelClass}>
                    Opening hours{" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <input
                    id="biz-hours"
                    value={hours}
                    maxLength={120}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="e.g. Mon–Sat, 8am–7pm"
                    className={fieldClass}
                  />
                </div>
              </Section>
            ) : null}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Section
              title={artisan ? "Photos of your work" : "Photos of your shop"}
              hint={
                artisan
                  ? `Add ${MIN_PHOTOS} to ${MAX_PHOTOS} real photos: your workshop or you at work, and work you've done. Tap a photo to choose the cover and the workshop photo.`
                  : `Add ${MIN_PHOTOS} to ${MAX_PHOTOS} real photos: the front of the shop (storefront), inside, and your goods. Tap a photo to choose the cover and the storefront.`
              }
            >
              <div {...err("photos")}>
                <input
                  ref={photoInput}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => addPhotos(e.target.files)}
                />
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {photos.map((p) => (
                    <div
                      key={p.id}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-sand"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-1 top-1 flex flex-wrap gap-1">
                        {cover === p.id ? (
                          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">
                            Cover
                          </span>
                        ) : null}
                        {storefront === p.id ? (
                          <span className="rounded-md bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {frontLabel}
                          </span>
                        ) : null}
                      </div>
                      <div className="absolute inset-x-1 bottom-1 flex gap-1">
                        <button
                          type="button"
                          onClick={() => setCover(p.id)}
                          className={cn(
                            "flex-1 rounded-md px-1 py-1 text-[10px] font-semibold",
                            cover === p.id
                              ? "bg-ink text-white"
                              : "bg-card/90 text-ink",
                          )}
                        >
                          Cover
                        </button>
                        <button
                          type="button"
                          onClick={() => setStorefront(p.id)}
                          className={cn(
                            "flex-1 rounded-md px-1 py-1 text-[10px] font-semibold",
                            storefront === p.id
                              ? "bg-brand-500 text-white"
                              : "bg-card/90 text-ink",
                          )}
                        >
                          {artisan ? "Workshop" : "Front"}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePhoto(p.id)}
                        aria-label="Remove photo"
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white"
                      >
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          aria-hidden
                        >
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
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        aria-hidden
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      Add photos
                    </button>
                  ) : null}
                </div>
                <p className="mt-2 text-xs text-muted">
                  {photos.length} of {MAX_PHOTOS} added
                  {photos.length < MIN_PHOTOS
                    ? `, ${MIN_PHOTOS - photos.length} more needed`
                    : ""}
                  . {previous ? "Please add your photos again." : ""}
                </p>
                <FieldError
                  message={errors.photos ?? errors.cover ?? errors.storefront}
                />
              </div>
            </Section>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Section
              title={artisan ? "Where are you based?" : "Where is your shop?"}
              hint={
                artisan
                  ? "Customers use this to find you, and to see who's closest to them."
                  : "Buyers use this to find you."
              }
            >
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
                  <TownPicker state={state} value={city} onChange={setCity} />
                  <FieldError message={errors.city} />
                </div>
              </div>

              <div {...err("address")}>
                <label htmlFor="biz-address" className={labelClass}>
                  {artisan ? "Workshop or base address" : "Shop address"}
                </label>
                <input
                  id="biz-address"
                  value={address}
                  maxLength={200}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 12 Oba Adesida Road"
                  className={fieldClass}
                />
                <FieldError message={errors.address} />
              </div>

              <div>
                <label htmlFor="biz-landmark" className={labelClass}>
                  Landmark{" "}
                  <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="biz-landmark"
                  value={landmark}
                  maxLength={120}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opposite First Bank"
                  className={fieldClass}
                />
              </div>

              <div className="rounded-2xl border border-line bg-paper p-4">
                <p className="text-sm font-bold">Pin your {place} on the map</p>
                <p className="mt-0.5 text-xs text-muted">
                  Do this while you&apos;re standing in your {place}, so
                  customers get directions straight to your door
                  {artisan ? " and we can show you to people nearby" : ""}.
                </p>
                {pin ? (
                  <div className="mt-3">
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
                        <span className="h-2 w-2 rounded-full bg-brand-500" />
                        Pinned
                      </span>
                      <a
                        href={mapsLink(pin.lat, pin.lng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold underline underline-offset-4"
                      >
                        Check it in Google Maps
                      </a>
                      <button
                        type="button"
                        onClick={removePin}
                        className="text-muted underline underline-offset-4"
                      >
                        Remove pin
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      {pin.lat}, {pin.lng}
                      {pinAccuracy !== null
                        ? ` · accurate to about ${pinAccuracy} m`
                        : ""}
                    </p>
                    {pinAccuracy !== null && pinAccuracy > 150 ? (
                      <p className="mt-1.5 text-xs text-ink-3">
                        This reading is rough. If the pin isn&apos;t on your
                        shop, pin again from your phone inside the shop, or
                        paste the exact location from Google Maps.
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={pinShop}
                      disabled={pinning}
                      className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {pinning ? (
                        <span
                          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
                          aria-hidden
                        />
                      ) : null}
                      {pinning ? "Finding you…" : `I'm at my ${place}: pin it`}
                    </button>
                    {!pasting ? (
                      <button
                        type="button"
                        onClick={() => setPasting(true)}
                        className="text-sm font-semibold underline underline-offset-4"
                      >
                        Paste from Google Maps
                      </button>
                    ) : null}
                  </div>
                )}
                {!pin && pasting ? (
                  <div className="mt-3">
                    <label
                      htmlFor="biz-pin-paste"
                      className="text-xs font-semibold"
                    >
                      In Google Maps, tap your shop and copy its location
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        id="biz-pin-paste"
                        value={pasted}
                        onChange={(e) => setPasted(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            usePasted();
                          }
                        }}
                        placeholder="e.g. 7.255235, 5.216691"
                        className={cn(fieldClass, "h-10 flex-1")}
                      />
                      <button
                        type="button"
                        onClick={usePasted}
                        className="h-10 shrink-0 rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold"
                      >
                        Use it
                      </button>
                    </div>
                  </div>
                ) : null}
                {pinError ? (
                  <p className="mt-2 text-xs text-danger-600">{pinError}</p>
                ) : null}
              </div>
            </Section>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Section
              title="CAC registration"
              hint="Optional. Registered businesses get a 'CAC registered' badge once we've checked the certificate."
            >
              {!showCac ? (
                <button
                  type="button"
                  onClick={() => setShowCac(true)}
                  className="text-sm font-semibold underline underline-offset-4"
                >
                  Add CAC details
                </button>
              ) : (
                <>
                  <div {...err("cac_number")}>
                    <label htmlFor="biz-cac" className={labelClass}>
                      CAC number
                    </label>
                    <input
                      id="biz-cac"
                      value={cacNumber}
                      maxLength={20}
                      onChange={(e) => setCacNumber(e.target.value)}
                      placeholder="e.g. RC 1234567 or BN 1234567"
                      className={fieldClass}
                    />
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
                    <p className="mt-1.5 text-xs text-muted">
                      Only our team can see this document.
                      {previous?.hasCacDocument && !cacFile
                        ? " Your earlier upload will be kept."
                        : ""}
                    </p>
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

            {/* Review */}
            <Section
              title="Check and send"
              hint="This is how your business will look."
            >
              <div className="overflow-hidden rounded-2xl border border-line">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt=""
                    className="h-36 w-full object-cover"
                  />
                ) : null}
                <div className="space-y-1 p-4 text-sm">
                  <p className="text-base font-extrabold">
                    {name || "Your business"}
                  </p>
                  <p className="text-muted">
                    {[address, city, states.find((x) => x.slug === state)?.name]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p className="text-muted">
                    {photos.length} photos ·{" "}
                    {artisan
                      ? [trade, ...extraTrades]
                          .map((t) => findTrade(t)?.name)
                          .filter(Boolean)
                          .join(", ")
                      : categories
                          .map(
                            (c) =>
                              rootCategories.find((r) => r.slug === c)?.name,
                          )
                          .filter(Boolean)
                          .join(", ")}
                    {pin ? " · pinned on the map" : ""}
                  </p>
                </div>
              </div>
            </Section>
          </>
        ) : null}
      </div>

      {errors.form ? (
        <p
          role="alert"
          className="mt-5 rounded-2xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger-600"
        >
          {errors.form}
        </p>
      ) : null}

      {/* Navigation: sticky at the bottom on phones */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-8 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
        <div className="flex items-center gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line-strong bg-card px-5 text-[15px] font-semibold hover:bg-sand"
            >
              Back
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => (last ? void submit() : next())}
            disabled={sending}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[10px] bg-ink px-6 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-60 sm:ml-auto sm:flex-none sm:px-10"
          >
            {sending ? (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                aria-hidden
              />
            ) : null}
            {last
              ? sending
                ? "Sending…"
                : previous
                  ? "Send again for review"
                  : "Send for review"
              : "Continue"}
          </button>
        </div>
        {last ? (
          <p className="mt-2 text-center text-xs text-muted sm:text-right">
            Our team checks every business by hand, usually within 1–2 working
            days.
          </p>
        ) : null}
      </div>
    </div>
  );
}
