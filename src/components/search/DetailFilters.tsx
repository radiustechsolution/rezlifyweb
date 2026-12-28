"use client";

import { useState } from "react";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { SizeSelect } from "@/components/ui/SizeSelect";
import { VehiclePick } from "@/components/vehicles/VehiclePick";
import { namesFor, useVehicleLists } from "@/lib/vehicles";
import { chartFor } from "@/lib/sizes";
import { filterFields, type CategoryField } from "@/lib/mock/category-fields";
import { cn } from "@/lib/utils";

/**
 * A sub-category's own filters (Type, Shoe size, Storage, Smart TV…), built from the same
 * details sellers fill in. Details that depend on another one (Shoe size on Type = Shoes)
 * appear once that one is chosen. Works inside a plain GET form too: every value is a named input.
 *
 * `values` holds the chosen details; Brand comes in as `brand` and goes out with the name "brand".
 */
export function DetailFilters({
  category,
  values,
  onChange,
  size = "md",
}: {
  category: string | undefined;
  values: Record<string, string>;
  onChange: (key: string, value: string | undefined) => void;
  size?: "md" | "lg";
}) {
  const fields = filterFields(category, values);
  const lists = useVehicleLists(fields.some((f) => f.list));
  if (!fields.length) return null;

  return (
    <div className="grid gap-3">
      {category === "vehicle-parts" && (
        <a href="/parts" className="text-sm font-semibold underline underline-offset-4">
          Find parts that fit your vehicle
        </a>
      )}
      {fields.map((f) => f.list ? (
        <VehiclePick key={`${category}-${f.key}-${f.list.includes(":") ? values[f.list.split(":")[1]] ?? "" : ""}`} name={`f_${f.key}`} label={cleanLabel(f.label)} placeholder={`Any ${cleanLabel(f.label).toLowerCase()}`} value={values[f.key] ?? ""} names={namesFor(lists, f.list, values)} typed={false} onChange={(v) => onChange(f.key, v || undefined)} />
      ) : (
        <DetailFilter
          key={`${category}-${f.key}`}
          category={category}
          field={f}
          value={values[f.key] ?? ""}
          onChange={(v) => onChange(f.key, v || undefined)}
          size={size}
        />
      ))}
    </div>
  );
}

const inputClass = (size: "md" | "lg") =>
  cn(
    "w-full rounded-[10px] border border-line-strong bg-card px-3 text-ink placeholder:text-subtle transition-colors hover:border-ink/25 focus:border-ink/40 focus:outline-none focus:ring-4 focus:ring-ink/5",
    size === "lg" ? "h-12 text-base sm:h-11 sm:text-sm" : "h-11 text-sm",
  );

const cleanLabel = (label: string) => label.replace(/\s*\(.*\)$/, "");
const nameFor = (key: string) => (key === "brand" ? "brand" : `f_${key}`);

function DetailFilter({
  category,
  field,
  value,
  onChange,
  size,
}: {
  category: string | undefined;
  field: CategoryField;
  value: string;
  onChange: (v: string) => void;
  size: "md" | "lg";
}) {
  const label = cleanLabel(field.label);

  // Shoe and dress sizes: the buyer picks Nigeria / UK / US sizing.
  const chart = chartFor(category, field.key);
  if (chart) {
    return (
      <SizeSelect
        chart={chart}
        label={label}
        name={nameFor(field.key)}
        value={value}
        onChange={onChange}
        placeholder={`Any ${label.toLowerCase()}`}
        anyOption={`Any ${label.toLowerCase()}`}
      />
    );
  }

  if (field.type === "select") {
    return (
      <FilterSelect
        label={label}
        name={nameFor(field.key)}
        placeholder={`Any ${label.toLowerCase()}`}
        anyOption={`Any ${label.toLowerCase()}`}
        value={value}
        onChange={onChange}
        options={(field.options ?? []).map((o) => ({ id: o, label: o }))}
      />
    );
  }

  if (field.type === "boolean") {
    const on = value === "yes";
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(on ? "" : "yes")}
        className="flex w-full items-center justify-between gap-4 rounded-xl px-1 py-1.5 text-left"
      >
        <span className="text-sm font-semibold text-ink">{label} only</span>
        <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-ink" : "bg-line-strong")}>
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
        </span>
        {on ? <input type="hidden" name={nameFor(field.key)} value="yes" /> : null}
      </button>
    );
  }

  if (field.type === "number") return <NumberRange field={field} value={value} onChange={onChange} size={size} />;

  return <TextFilter field={field} value={value} onChange={onChange} size={size} />;
}

/** Min–max for a number (screen size, kVA…), sent as "min-max". Applied on Enter or when leaving the box. */
function NumberRange({ field, value, onChange, size }: { field: CategoryField; value: string; onChange: (v: string) => void; size: "md" | "lg" }) {
  const [initialMin = "", initialMax = ""] = value.split("-");
  const [min, setMin] = useState(initialMin);
  const [max, setMax] = useState(initialMax);
  const combined = min || max ? `${min}-${max}` : "";
  const apply = () => {
    if (combined !== value) onChange(combined);
  };
  const label = cleanLabel(field.label);
  const unit = field.label.match(/\(([^)]+)\)/)?.[1];

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-muted">
        {label}
        {unit ? ` (${unit})` : ""}
      </span>
      <div className="flex items-center gap-2">
        <input
          aria-label={`Minimum ${label.toLowerCase()}`}
          inputMode="decimal"
          placeholder="Min"
          value={min}
          onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))}
          onBlur={apply}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), apply())}
          className={inputClass(size)}
        />
        <span className="text-subtle">–</span>
        <input
          aria-label={`Maximum ${label.toLowerCase()}`}
          inputMode="decimal"
          placeholder="Max"
          value={max}
          onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ""))}
          onBlur={apply}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), apply())}
          className={inputClass(size)}
        />
      </div>
      {combined ? <input type="hidden" name={nameFor(field.key)} value={combined} /> : null}
    </div>
  );
}

/** Free text like a course code ("CSC 201"); matches any part. */
function TextFilter({ field, value, onChange, size }: { field: CategoryField; value: string; onChange: (v: string) => void; size: "md" | "lg" }) {
  const [text, setText] = useState(value);
  const apply = () => {
    if (text.trim() !== value) onChange(text.trim());
  };
  const id = `df-${field.key}`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-muted">
        {cleanLabel(field.label)}
      </label>
      <input
        id={id}
        value={text}
        placeholder={field.label.match(/\(e\.g\. ([^)]+)\)/)?.[1] ?? "Any"}
        onChange={(e) => setText(e.target.value.slice(0, 60))}
        onBlur={apply}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), apply())}
        className={inputClass(size)}
      />
      {text.trim() ? <input type="hidden" name={nameFor(field.key)} value={text.trim()} /> : null}
    </div>
  );
}
