"use client";

import { FilterSelect } from "@/components/ui/FilterSelect";
import { useSizeSystem } from "@/lib/size-system";
import { sizeLabel, sizeValues, systemsFor, type SizeChart } from "@/lib/sizes";
import { cn } from "@/lib/utils";

/**
 * A size picker with a Nigeria / UK / US switch. People choose sizes the way they know them;
 * the same stored value is saved either way, so sellers and buyers always match.
 * Their choice is remembered on this device.
 */
export function SizeSelect({
  chart,
  label,
  name,
  value,
  onChange,
  anyOption,
  placeholder = "Choose",
}: {
  chart: SizeChart;
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  anyOption?: string;
  placeholder?: string;
}) {
  const [system, setSystem] = useSizeSystem(chart);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <div role="radiogroup" aria-label="Size system" className="flex gap-0.5 rounded-lg bg-sand p-0.5">
          {systemsFor(chart).map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={system === s.id}
              onClick={() => setSystem(s.id)}
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors",
                system === s.id ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <FilterSelect
        label={label}
        hideLabel
        name={name}
        placeholder={placeholder}
        anyOption={anyOption}
        value={value}
        onChange={onChange}
        options={sizeValues[chart].map((v) => ({ id: v, label: sizeLabel(chart, v, system) }))}
      />
    </div>
  );
}
