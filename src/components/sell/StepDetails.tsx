"use client";

import { FilterSelect } from "@/components/ui/FilterSelect";
import { SizeSelect } from "@/components/ui/SizeSelect";
import { FitsEditor } from "@/components/vehicles/FitsEditor";
import { VehiclePick } from "@/components/vehicles/VehiclePick";
import { isChatOnly, isProperty } from "@/lib/mock/categories";
import { isFeeField } from "@/lib/property";
import { namesFor, useVehicleLists } from "@/lib/vehicles";
import { ImproveAd } from "./ImproveAd";
import { chartFor } from "@/lib/sizes";
import { cleanSpecs, conditionsFor, visibleFields } from "@/lib/mock/category-fields";
import { ChoiceChip, FieldError, StepHeading, Switch } from "./Fields";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, TITLE_MAX, fieldClass, labelClass, type Errors, type SellForm } from "./types";

type Props = {
  form: SellForm;
  errors: Errors;
  set: <K extends keyof SellForm>(key: K, value: SellForm[K]) => void;
  /** Show "Improve my ad" (when an AI key is set up on the server). */
  aiWriting?: boolean;
};

export function StepDetails({ form, errors, set, aiWriting = false }: Props) {
  const lists = useVehicleLists(isChatOnly(form.category));
  // Only the details that fit this category and the answers so far (shoe size appears once Type is Shoes).
  const fields = visibleFields(form.category, form.specs);
  const conditions = conditionsFor(form.category);

  // Changing an answer can hide other details (Shoes -> Clothing hides shoe size), so drop those answers too.
  const setSpec = (key: string, value: string) => set("specs", cleanSpecs(form.category, { ...form.specs, [key]: value }));

  return (
    <div className="space-y-6">
      <StepHeading title="Describe your item" hint="Clear details mean fewer questions and faster sales." />

      <div>
        <label htmlFor="sell-title" className={labelClass}>
          Title
        </label>
        <input
          id="sell-title"
          value={form.title}
          maxLength={TITLE_MAX}
          onChange={(e) => set("title", e.target.value)}
          placeholder="e.g. iPhone 13 Pro 256GB, Sierra Blue"
          className={fieldClass}
        />
        <div className="mt-1 flex justify-between gap-3">
          <FieldError message={errors.title} />
          <span className="ml-auto mt-1.5 text-xs text-subtle">
            {form.title.length}/{TITLE_MAX}
          </span>
        </div>
      </div>

      {isProperty(form.category) ? null : (
      <div>
        <p className={labelClass}>Condition</p>
        <div className="flex flex-wrap gap-2">
          {conditions.map((c) => (
            <ChoiceChip key={c.value} active={form.condition === c.value} onClick={() => set("condition", c.value)}>
              {c.label}
            </ChoiceChip>
          ))}
        </div>
        <FieldError message={errors.condition} />
      </div>
      )}

      {fields.length ? (
        <div className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
          <p className="text-sm font-bold">{isProperty(form.category) ? "About the property" : "Item details"}</p>
          <p className="mt-0.5 text-xs text-muted">Buyers use these to filter. Fields marked * are required.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {/* A property's fees are asked with the price. */}
            {fields.filter((f) => !isFeeField(f.key)).map((f) => {
              const label = `${f.label}${f.required ? " *" : ""}`;
              const value = form.specs[f.key] ?? "";
              const error = errors[`spec_${f.key}`];

              if (f.list) {
                // A new make or group empties the model or part picked under the old one.
                const child = f.key === "make" ? "model" : f.key === "group" ? "part" : null;
                return (
                  <div key={`${f.key}-${f.list.includes(":") ? form.specs[f.list.split(":")[1]] ?? "" : ""}`}>
                    <VehiclePick
                      label={label}
                      value={value}
                      names={namesFor(lists, f.list, form.specs)}
                      onChange={(v) => set("specs", cleanSpecs(form.category, { ...form.specs, [f.key]: v, ...(child && v !== value ? { [child]: "" } : {}) }))}
                    />
                    <FieldError message={error} />
                  </div>
                );
              }

              const chart = chartFor(form.category, f.key);
              if (chart) {
                return (
                  <div key={f.key}>
                    <SizeSelect chart={chart} label={label} name={`spec_${f.key}`} value={value} onChange={(v) => setSpec(f.key, v)} />
                    <FieldError message={error} />
                  </div>
                );
              }

              if (f.type === "select") {
                return (
                  <div key={f.key}>
                    <FilterSelect
                      label={label}
                      name={`spec_${f.key}`}
                      placeholder="Choose"
                      value={value}
                      onChange={(v) => setSpec(f.key, v)}
                      options={(f.options ?? []).map((o) => ({ id: o, label: o }))}
                    />
                    <FieldError message={error} />
                  </div>
                );
              }

              if (f.type === "date") {
                // Best-before dates can't be in the past.
                const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
                return (
                  <div key={f.key}>
                    <label htmlFor={`spec-${f.key}`} className="mb-1.5 block text-xs font-semibold text-muted">
                      {label}
                    </label>
                    <input
                      id={`spec-${f.key}`}
                      type="date"
                      value={value}
                      min={f.key === "best_before" ? today : undefined}
                      onChange={(e) => setSpec(f.key, e.target.value)}
                      className={fieldClass}
                    />
                    {f.key === "best_before" ? <p className="mt-1 text-xs text-muted">Your ad is hidden from buyers after this date.</p> : null}
                    <FieldError message={error} />
                  </div>
                );
              }

              if (f.type === "boolean") {
                return (
                  <div key={f.key} className="sm:pt-6">
                    <Switch label={f.label} checked={value === "yes"} onChange={(v) => setSpec(f.key, v ? "yes" : "")} />
                  </div>
                );
              }

              return (
                <div key={f.key}>
                  <label htmlFor={`spec-${f.key}`} className="mb-1.5 block text-xs font-semibold text-muted">
                    {label}
                  </label>
                  <input
                    id={`spec-${f.key}`}
                    value={value}
                    inputMode={f.type === "number" ? "decimal" : undefined}
                    onChange={(e) => setSpec(f.key, f.type === "number" ? e.target.value.replace(/[^\d.]/g, "") : e.target.value)}
                    className={fieldClass}
                  />
                  <FieldError message={error} />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {form.specs.fit === "A particular vehicle" ? <FitsEditor fits={form.fits ?? []} lists={lists} onChange={(v) => set("fits", v)} error={errors.fits} /> : null}

      <div>
        <label htmlFor="sell-description" className={labelClass}>
          Description
        </label>
        <textarea
          id="sell-description"
          rows={6}
          value={form.description}
          maxLength={DESCRIPTION_MAX}
          onChange={(e) => set("description", e.target.value)}
          placeholder="What's included? Any faults or repairs? Why are you selling? Where can buyers check it?"
          className={`${fieldClass} h-auto resize-y py-3 leading-relaxed`}
        />
        <div className="mt-1 flex justify-between gap-3">
          <FieldError message={errors.description} />
          <span className="ml-auto mt-1.5 text-xs text-subtle">
            {form.description.length < DESCRIPTION_MIN
              ? `${DESCRIPTION_MIN - form.description.length} more characters needed`
              : `${form.description.length}/${DESCRIPTION_MAX}`}
          </span>
        </div>
      </div>

      {aiWriting ? (
        <ImproveAd
          form={form}
          onUse={(better) => {
            set("title", better.title.slice(0, TITLE_MAX));
            set("description", better.description.slice(0, DESCRIPTION_MAX));
          }}
        />
      ) : null}
    </div>
  );
}
