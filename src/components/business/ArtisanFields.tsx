"use client";

import { ChoiceChip, FieldError } from "@/components/sell/Fields";
import { fieldClass, labelClass } from "@/components/sell/types";
import { FilterSelect } from "@/components/ui/FilterSelect";
import type { ArtisanDetails } from "@/lib/business";
import { findTrade, MAX_EXTRA_TRADES, serviceModes, sideOf, tradeGroups, travelChoices, type ServiceMode, type Side } from "@/lib/trades";
import { cn } from "@/lib/utils";

/** What an artisan offers, as filled in on a form. */
export type ArtisanValue = {
  trade: string;
  extraTrades: string[];
  modes: ServiceMode[];
  /** They changed the ways of working themselves (so picking a trade no longer resets them). */
  modesTouched: boolean;
  travelKm: number | null;
  years: string;
};

type Errors = Partial<Record<string, string>>;

/** Start from what they sent before, if anything. */
export function artisanValue(previous?: ArtisanDetails | null): ArtisanValue {
  return {
    trade: previous?.trade?.slug ?? "",
    extraTrades: previous?.extraTrades.map((t) => t.slug) ?? [],
    modes: previous?.modes ?? [],
    modesTouched: Boolean(previous),
    travelKm: previous?.travelKm ?? null,
    years: previous?.yearsExperience != null ? String(previous.yearsExperience) : "",
  };
}

/** Problems to fix before sending. */
export function checkArtisan(v: ArtisanValue): Errors {
  const e: Errors = {};
  if (!v.trade) e.trade = "Pick your main trade, e.g. Barber or Tailor.";
  if (!v.modes.length) e.service_modes = "Choose how you work with customers.";
  if (v.modes.includes("home") && !v.travelKm) e.travel_km = "Choose how far you can travel to customers.";
  if (v.years.trim() && !/^\d{1,2}$/.test(v.years.trim())) e.years_experience = "Enter your years of experience as a number, e.g. 5.";
  return e;
}

/** Adds the answers to a form being sent to the API. */
export function appendArtisan(data: FormData, v: ArtisanValue) {
  data.set("trade", v.trade);
  v.extraTrades.forEach((t) => data.append("extra_trades[]", t));
  v.modes.forEach((m) => data.append("service_modes[]", m));
  if (v.modes.includes("home") && v.travelKm) data.set("travel_km", String(v.travelKm));
  if (v.years.trim()) data.set("years_experience", v.years.trim());
}

/**
 * Trade options for the select, grouped (Beauty and grooming → Barber…), leaving out ones already
 * picked. Their own side comes first (professionals see Design, Tech, Legal… first), but anyone can
 * pick from both: a tailor who also designs logos, a CAC agent who also sews.
 */
const tradeOptions = (skip: string[], side: Side) =>
  [...tradeGroups]
    .sort((a, b) => Number(sideOf(b) === side) - Number(sideOf(a) === side))
    .map((g) => ({ label: g.name, options: g.trades.filter((t) => !skip.includes(t.slug)).map((t) => ({ id: t.slug, label: t.name })) }))
    .filter((g) => g.options.length);

/**
 * The artisan questions: main trade, up to 2 more, how they work with customers,
 * how far they travel (if they go to customers) and years of experience.
 * Used when applying as an artisan, and when an approved shop adds services.
 */
export function ArtisanFields({ value, onChange, errors, side = "artisan" }: { value: ArtisanValue; onChange: (v: ArtisanValue) => void; errors: Errors; side?: Side }) {
  const pro = side === "professional";
  const { trade, extraTrades, modes, travelKm, years } = value;
  const err = (k: string) => (errors[k] ? { "data-error": "true" } : {});

  const setExtraTrades = (fn: (list: string[]) => string[]) => onChange({ ...value, extraTrades: fn(extraTrades) });
  const setTravelKm = (km: number) => onChange({ ...value, travelKm: km });
  const setYears = (y: string) => onChange({ ...value, years: y });

  function pickTrade(slug: string) {
    // Until they choose for themselves, tick the ways this trade usually works.
    const found = findTrade(slug);
    onChange({
      ...value,
      trade: slug,
      extraTrades: extraTrades.filter((t) => t !== slug),
      modes: found && !value.modesTouched ? found.modes : modes,
    });
  }

  function toggleMode(mode: ServiceMode) {
    onChange({ ...value, modesTouched: true, modes: modes.includes(mode) ? modes.filter((m) => m !== mode) : [...modes, mode] });
  }

  return (
    <>
      <div {...err("trade")}>
        <FilterSelect
          label={pro ? "Your main service" : "Your main trade"}
          name="trade"
          placeholder="Choose your trade"
          value={trade}
          onChange={pickTrade}
          groups={tradeOptions([], side)}
          clearable={false}
        />
        <FieldError message={errors.trade} />
      </div>

      {trade ? (
        <div {...err("extra_trades")}>
          <p className={labelClass}>
            {pro ? "Other services you offer" : "Other trades you do"}{" "}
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
              groups={tradeOptions([trade, ...extraTrades], side)}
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
  );
}
